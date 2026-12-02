"""Admin-scoped team and global participant management services."""

from decimal import Decimal
import secrets

from django.db import transaction
from django.db.models import Q
from rest_framework.exceptions import NotFound, ValidationError

from apps.common.db_context import lock_for_update
from apps.common.exceptions import Conflict
from apps.common.models import Certificate
from apps.common.services import notify_team_members, notify_user, record_audit
from apps.competition.models import Event, Round, RoundCriteria
from apps.payments.models import MemberPayment, PaymentConfig
from apps.payments.services import (
    PaymentStateError,
    ensure_payment_rows_for_team,
    get_payment_config,
    handle_joiner_payment,
)
from apps.scores.models import Score
from apps.users.models import User

from .models import Team, TeamJoinRequest
from .services import _user_is_in_another_team, admin_update_status, assign_volunteer
from .volunteer_services import (
    _payment_maps,
    _score_maps,
    _serialize_activity_for_teams,
    serialize_score_item,
)


def _get_team_or_404(team_id):
    try:
        return Team.objects.select_related(
            "event", "leader", "member_2", "assigned_volunteer"
        ).get(pk=team_id)
    except Team.DoesNotExist as exc:
        raise NotFound("Team not found.") from exc


def _resolve_participant_user(user_id=None, email=None, field_name="leader"):
    if user_id is not None:
        user = User.objects.filter(pk=user_id).first()
        if user is None:
            raise ValidationError({f"{field_name}_id": "User not found."})
    elif email:
        user = User.objects.filter(email__iexact=email.strip().lower()).first()
        if user is None:
            raise ValidationError(
                {f"{field_name}_email": "No registered user with that email address."}
            )
    else:
        raise ValidationError({field_name: f"Provide {field_name}_id or {field_name}_email."})

    if not user.is_active:
        raise ValidationError({field_name: "Selected user account is inactive."})
    if user.role == User.Role.VOLUNTEER:
        raise Conflict("A volunteer cannot be added as a team participant.")
    return user


def serialize_admin_participant(user, team, role_in_team, payment_status, team_score=0.0):
    return {
        "id": str(user.pk),
        "identifier": str(user.pk).split("-")[0].upper(),
        "team_id": str(team.pk),
        "team_identifier": str(team.pk).split("-")[0].upper(),
        "team_name": team.name,
        "team_institution": team.institution,
        "team_approval_status": team.approval_status,
        "event_id": str(team.event_id),
        "event_title": team.event.title if team.event else None,
        "event_is_completed": bool(team.event.is_completed) if team.event else False,
        "role_in_team": role_in_team,
        "full_name": user.full_name,
        "email": user.email,
        "usn": user.usn,
        "department": user.department,
        "contact_number": user.contact_number,
        "role": user.role,
        "is_active": user.is_active,
        "payment_status": payment_status,
        "team_score": team_score,
        "created_at": user.created_at.isoformat() if user.created_at else None,
        "updated_at": user.updated_at.isoformat() if user.updated_at else None,
    }


def serialize_admin_team(
    team,
    member_pay_map=None,
    team_pay_map=None,
    score_totals=None,
    score_counts=None,
):
    if member_pay_map is None or team_pay_map is None:
        member_pay_map, team_pay_map = _payment_maps([team])
    if score_totals is None or score_counts is None:
        score_totals, score_counts = _score_maps([team])

    def _member_summary(u):
        if u is None:
            return None
        return {
            "id": str(u.pk),
            "email": u.email,
            "full_name": u.full_name,
            "usn": u.usn,
            "department": u.department,
            "contact_number": u.contact_number,
        }

    return {
        "id": str(team.pk),
        "identifier": str(team.pk).split("-")[0].upper(),
        "event_id": str(team.event_id),
        "event_title": team.event.title if team.event else None,
        "event_is_completed": bool(team.event.is_completed) if team.event else False,
        "name": team.name,
        "institution": team.institution,
        "team_size": team.team_size,
        "leader": _member_summary(team.leader),
        "member_2": _member_summary(team.member_2),
        "assigned_volunteer": _member_summary(team.assigned_volunteer),
        "approval_status": team.approval_status,
        "payment_status": team_pay_map.get(team.pk, "NOT_SUBMITTED"),
        "total_score": float(score_totals.get(team.pk, Decimal("0"))),
        "scores_count": score_counts.get(team.pk, 0),
        "reviewed_at": team.reviewed_at.isoformat() if team.reviewed_at else None,
        "created_at": team.created_at.isoformat() if team.created_at else None,
        "updated_at": team.updated_at.isoformat() if team.updated_at else None,
    }


def _serialize_all_rounds_for_event(event_id):
    rounds = Round.objects.filter(event_id=event_id).select_related("event").order_by("sequence")
    criteria_by_round = {}
    for c in RoundCriteria.objects.filter(round__in=rounds).order_by("sort_order", "label"):
        criteria_by_round.setdefault(c.round_id, []).append(
            {
                "id": str(c.pk),
                "criterion_key": c.criterion_key,
                "label": c.label,
                "max_score": float(c.max_score),
                "weight": float(c.weight),
                "sort_order": c.sort_order,
                "is_active": c.is_active,
            }
        )
    return [
        {
            "id": str(r.pk),
            "event_id": str(r.event_id),
            "event_title": r.event.title if r.event else None,
            "name": r.name,
            "sequence": r.sequence,
            "description": r.description,
            "status": r.status,
            "is_scoring_open": bool(r.is_scoring_open),
            "starts_at": r.starts_at.isoformat() if r.starts_at else None,
            "ends_at": r.ends_at.isoformat() if r.ends_at else None,
            "criteria": criteria_by_round.get(r.pk, []),
        }
        for r in rounds
    ]


@transaction.atomic
def admin_create_team(validated_data, actor):
    event = Event.objects.filter(pk=validated_data["event_id"]).first()
    if event is None:
        raise NotFound("Event not found.")

    name = validated_data["name"].strip()
    if Team.objects.filter(event=event, name__iexact=name).exists():
        raise Conflict("A team with this name already exists for this event.")

    leader = _resolve_participant_user(
        user_id=validated_data.get("leader_id"),
        email=validated_data.get("leader_email"),
        field_name="leader",
    )
    if _user_is_in_another_team(leader.pk, event.pk):
        raise Conflict("The selected leader already belongs to a team for this event.")

    member_2 = None
    if validated_data.get("member_2_id") or validated_data.get("member_email"):
        member_2 = _resolve_participant_user(
            user_id=validated_data.get("member_2_id"),
            email=validated_data.get("member_email"),
            field_name="member_2",
        )
        if member_2.pk == leader.pk:
            raise ValidationError({"member_2": "Leader and second member must be distinct users."})
        if _user_is_in_another_team(member_2.pk, event.pk):
            raise Conflict("The selected second member already belongs to a team for this event.")

    team = Team.objects.create(
        event=event,
        name=name,
        institution=validated_data["institution"].strip(),
        team_size=2 if member_2 else 1,
        leader=leader,
        member_2=member_2,
    )

    for member in (leader, member_2):
        if member is not None and member.role != User.Role.PARTICIPANT:
            member.role = User.Role.PARTICIPANT
            member.save(update_fields=["role", "updated_at"])
            record_audit(
                actor,
                "ROLE_PROMOTION",
                target_user=member,
                target_team=team,
                changes={"role": User.Role.PARTICIPANT},
            )

    try:
        ensure_payment_rows_for_team(team)
    except PaymentStateError:
        pass

    record_audit(
        actor,
        "TEAM_CREATED",
        target_team=team,
        changes={"event_id": str(event.pk), "name": team.name},
    )

    volunteer_id = validated_data.get("assigned_volunteer_id")
    if volunteer_id is not None:
        team = assign_volunteer(team, volunteer_id, actor)

    approval_status = validated_data.get("approval_status")
    if approval_status and approval_status != Team.ApprovalStatus.PENDING:
        team = admin_update_status(team, approval_status, actor)

    notify_team_members(
        team,
        notification_type="SYSTEM",
        title="Team created by admin",
        body=f"Team {team.name} has been registered for {event.title}.",
        event=event,
    )
    return _get_team_or_404(team.pk)


def get_admin_team_detail(team_id):
    team = _get_team_or_404(team_id)
    member_pay_map, team_pay_map = _payment_maps([team])
    score_totals, score_counts = _score_maps([team])
    team_score = float(score_totals.get(team.pk, Decimal("0")))

    participants = [
        serialize_admin_participant(
            team.leader,
            team,
            "LEADER",
            member_pay_map.get((team.pk, team.leader_id), "NOT_SUBMITTED"),
            team_score=team_score,
        )
    ]
    if team.member_2 is not None:
        participants.append(
            serialize_admin_participant(
                team.member_2,
                team,
                "MEMBER_2",
                member_pay_map.get((team.pk, team.member_2_id), "NOT_SUBMITTED"),
                team_score=team_score,
            )
        )

    scores = (
        Score.objects.filter(team=team)
        .select_related(
            "team",
            "round",
            "criterion",
            "updated_by_user",
            "updated_by_admin",
            "awarded_by",
        )
        .order_by("round__sequence", "criterion__sort_order")
    )

    join_requests = [
        {
            "id": str(jr.pk),
            "requester_id": str(jr.requester_id),
            "requester_name": jr.requester.full_name,
            "requester_email": jr.requester.email,
            "requester_usn": jr.requester.usn,
            "status": jr.status,
            "created_at": jr.created_at.isoformat() if jr.created_at else None,
        }
        for jr in team.join_requests.select_related("requester").order_by("-created_at")
    ]

    return {
        "team": serialize_admin_team(
            team, member_pay_map, team_pay_map, score_totals, score_counts
        ),
        "participants": participants,
        "join_requests": join_requests,
        "rounds": _serialize_all_rounds_for_event(team.event_id),
        "scores": [serialize_score_item(s) for s in scores],
        "total_score": team_score,
        "recent_activity": _serialize_activity_for_teams([team.pk], limit=20),
    }


@transaction.atomic
def admin_update_team(team_id, validated_data, actor):
    team = (
        lock_for_update(
            Team.objects.select_related(
                "event", "leader", "member_2", "assigned_volunteer"
            )
        )
        .filter(pk=team_id)
        .first()
    )
    if team is None:
        raise NotFound("Team not found.")

    changes = {}
    if "name" in validated_data:
        name = validated_data["name"].strip()
        if Team.objects.filter(event=team.event, name__iexact=name).exclude(pk=team.pk).exists():
            raise Conflict("A team with this name already exists for this event.")
        if team.name != name:
            changes["name"] = {"before": team.name, "after": name}
            team.name = name

    if "institution" in validated_data:
        institution = validated_data["institution"].strip()
        if team.institution != institution:
            changes["institution"] = {"before": team.institution, "after": institution}
            team.institution = institution

    if changes:
        team.save(update_fields=["name", "institution", "updated_at"])
        record_audit(actor, "TEAM_UPDATED", target_team=team, changes=changes)

    if "approval_status" in validated_data:
        team = admin_update_status(team, validated_data["approval_status"], actor)

    if "assigned_volunteer_id" in validated_data:
        team = assign_volunteer(team, validated_data["assigned_volunteer_id"], actor)

    return _get_team_or_404(team.pk)


@transaction.atomic
def admin_delete_team(team_id, actor, *, force=False):
    from apps.common.permissions import is_super_admin
    from apps.competition.models import Match
    from rest_framework.exceptions import PermissionDenied

    if force and not is_super_admin(actor):
        raise PermissionDenied("Only a SUPER_ADMIN can force-delete a team with linked records.")

    team = (
        lock_for_update(
            Team.objects.select_related("event", "leader", "member_2")
        )
        .filter(pk=team_id)
        .first()
    )
    if team is None:
        raise NotFound("Team not found.")

    if not force:
        if Certificate.objects.filter(team=team).exists():
            raise Conflict("Cannot delete a team with issued participation certificates.")
        if Score.objects.filter(team=team).exists():
            raise Conflict("Cannot delete a team that has recorded scores.")
        if MemberPayment.objects.filter(
            team=team, status__in=[MemberPayment.Status.SUBMITTED, MemberPayment.Status.VERIFIED]
        ).exists():
            raise Conflict("Cannot delete a team with submitted or verified payment records.")
    else:
        Score.objects.filter(team=team).delete()
        Certificate.objects.filter(team=team).delete()
        Match.objects.filter(
            Q(team_a_id=team.pk) | Q(team_b_id=team.pk) | Q(winner_team_id=team.pk)
        ).delete()

    former_members = [m for m in (team.leader, team.member_2) if m is not None]
    team_name = team.name
    team_pk = team.pk
    event_id = str(team.event_id)

    MemberPayment.objects.filter(team=team).delete()
    TeamJoinRequest.objects.filter(team=team).delete()

    record_audit(
        actor,
        "TEAM_FORCE_DELETED" if force else "TEAM_DELETED",
        target_team_id=team_pk,
        changes={"team_id": str(team_pk), "name": team_name, "event_id": event_id},
    )
    team.delete()

    for member in former_members:
        still_in_team = (
            Team.objects.filter(leader_id=member.pk).exists()
            or Team.objects.filter(member_2_id=member.pk).exists()
        )
        if not still_in_team and member.role == User.Role.PARTICIPANT:
            member.role = User.Role.USER
            member.save(update_fields=["role", "updated_at"])


def list_admin_participants(
    *, search="", team_id=None, event_id=None, approval_status="", payment_status="", role_in_team=""
):
    queryset = Team.objects.select_related(
        "event", "leader", "member_2", "assigned_volunteer"
    ).all()
    if team_id:
        queryset = queryset.filter(pk=team_id)
    if event_id:
        queryset = queryset.filter(event_id=event_id)
    if approval_status:
        queryset = queryset.filter(approval_status=approval_status)

    teams = list(queryset.order_by("name"))
    member_pay_map, _ = _payment_maps(teams)
    score_totals, _ = _score_maps(teams)

    participants = []
    for team in teams:
        team_score = float(score_totals.get(team.pk, Decimal("0")))
        participants.append(
            serialize_admin_participant(
                team.leader,
                team,
                "LEADER",
                member_pay_map.get((team.pk, team.leader_id), "NOT_SUBMITTED"),
                team_score=team_score,
            )
        )
        if team.member_2 is not None:
            participants.append(
                serialize_admin_participant(
                    team.member_2,
                    team,
                    "MEMBER_2",
                    member_pay_map.get((team.pk, team.member_2_id), "NOT_SUBMITTED"),
                    team_score=team_score,
                )
            )

    q = (search or "").strip().lower()
    r_filter = (role_in_team or "").strip().upper()
    p_filter = (payment_status or "").strip().upper()

    filtered = []
    for item in participants:
        if r_filter and item["role_in_team"] != r_filter:
            continue
        if p_filter and item["payment_status"] != p_filter:
            continue
        if q:
            haystack = " ".join(
                [
                    item["id"],
                    item["identifier"],
                    item["full_name"] or "",
                    item["email"] or "",
                    item["usn"] or "",
                    item["department"] or "",
                    item["team_name"] or "",
                    item["team_identifier"] or "",
                ]
            ).lower()
            if q not in haystack:
                continue
        filtered.append(item)
    return filtered


@transaction.atomic
def admin_add_participant(validated_data, actor):
    team = (
        lock_for_update(
            Team.objects.select_related("event", "leader", "member_2")
        )
        .filter(pk=validated_data["team_id"])
        .first()
    )
    if team is None:
        raise NotFound("Team not found.")

    if team.team_size >= 2 or team.member_2_id is not None:
        raise Conflict("This team already has the maximum of 2 participants.")

    user_id = validated_data.get("user_id")
    if user_id is not None:
        participant = _resolve_participant_user(user_id=user_id, field_name="user")
        if _user_is_in_another_team(participant.pk, team.event_id):
            raise Conflict("This user already belongs to a team for this event.")
        if participant.role != User.Role.PARTICIPANT:
            participant.role = User.Role.PARTICIPANT
            participant.save(update_fields=["role", "updated_at"])
    else:
        email = validated_data["email"]
        usn = validated_data["usn"]
        existing_by_email = User.objects.filter(email__iexact=email).first()
        existing_by_usn = User.objects.filter(usn__iexact=usn).first()

        if existing_by_email is not None:
            if existing_by_email.role == User.Role.VOLUNTEER:
                raise Conflict("A volunteer cannot be added as a team participant.")
            if _user_is_in_another_team(existing_by_email.pk, team.event_id):
                raise Conflict("This participant already belongs to a team for this event.")
            if existing_by_usn is not None and existing_by_usn.pk != existing_by_email.pk:
                raise Conflict("A participant with this USN already exists.")
            if existing_by_email.usn.upper() != usn:
                raise Conflict("A user with this email already exists with a different USN.")
            participant = existing_by_email
            if participant.role != User.Role.PARTICIPANT:
                participant.role = User.Role.PARTICIPANT
                participant.save(update_fields=["role", "updated_at"])
        elif existing_by_usn is not None:
            raise Conflict("A participant with this USN already exists.")
        else:
            participant = User.objects.create_user(
                email=email,
                password=secrets.token_urlsafe(18),
                full_name=validated_data["full_name"],
                usn=usn,
                department=validated_data["department"],
                contact_number=validated_data["contact_number"],
                role=User.Role.PARTICIPANT,
            )

    team.member_2 = participant
    team.team_size = 2
    team.save(update_fields=["member_2", "team_size", "updated_at"])

    try:
        handle_joiner_payment(team, participant)
    except PaymentStateError:
        pass

    record_audit(
        actor,
        "PARTICIPANT_ADDED",
        target_team=team,
        target_user=participant,
        changes={"usn": participant.usn, "email": participant.email},
    )

    member_pay_map, _ = _payment_maps([team])
    score_totals, _ = _score_maps([team])
    return serialize_admin_participant(
        participant,
        team,
        "MEMBER_2",
        member_pay_map.get((team.pk, participant.pk), "NOT_SUBMITTED"),
        team_score=float(score_totals.get(team.pk, Decimal("0"))),
    )


@transaction.atomic
def admin_update_participant(user_id, validated_data, actor):
    participant = User.objects.select_for_update().filter(pk=user_id).first()
    if participant is None:
        raise NotFound("Participant not found.")

    team_id = validated_data.get("team_id")
    if team_id:
        team = (
            lock_for_update(
                Team.objects.select_related("event", "leader", "member_2")
            )
            .filter(pk=team_id)
            .first()
        )
        if team is None or user_id not in {team.leader_id, team.member_2_id}:
            raise NotFound("Participant does not belong to the specified team.")
    else:
        team = (
            lock_for_update(
                Team.objects.filter(Q(leader_id=user_id) | Q(member_2_id=user_id))
                .select_related("event", "leader", "member_2")
            )
            .order_by("-created_at")
            .first()
        )
        if team is None:
            raise NotFound("User is not a participant in any team.")

    changes = {}
    if "email" in validated_data:
        new_email = validated_data["email"]
        if User.objects.filter(email__iexact=new_email).exclude(pk=participant.pk).exists():
            raise Conflict("A user with this email already exists.")
        if participant.email != new_email:
            changes["email"] = {"before": participant.email, "after": new_email}
            participant.email = new_email

    if "usn" in validated_data:
        new_usn = validated_data["usn"]
        if User.objects.filter(usn__iexact=new_usn).exclude(pk=participant.pk).exists():
            raise Conflict("A user with this USN already exists.")
        if participant.usn != new_usn:
            changes["usn"] = {"before": participant.usn, "after": new_usn}
            participant.usn = new_usn

    for field in ("full_name", "department", "contact_number"):
        if field in validated_data:
            new_val = validated_data[field]
            if getattr(participant, field) != new_val:
                changes[field] = {"before": getattr(participant, field), "after": new_val}
                setattr(participant, field, new_val)

    if changes:
        participant.save()
        record_audit(
            actor,
            "PARTICIPANT_UPDATED",
            target_team=team,
            target_user=participant,
            changes=changes,
        )

    move_to_team_id = validated_data.get("move_to_team_id")
    if move_to_team_id and str(move_to_team_id) != str(team.pk):
        if team.leader_id == participant.pk:
            raise Conflict(
                "Cannot move a team leader to another team. Reassign or remove the second member instead."
            )
        target_team = (
            lock_for_update(
                Team.objects.select_related("event", "leader", "member_2")
            )
            .filter(pk=move_to_team_id)
            .first()
        )
        if target_team is None:
            raise NotFound("Destination team not found.")
        if target_team.team_size >= 2 or target_team.member_2_id is not None:
            raise Conflict("Destination team already has 2 participants.")
        if _user_is_in_another_team(
            participant.pk, target_team.event_id, exclude_team_id=team.pk
        ):
            raise Conflict("Participant already belongs to another team in the destination event.")
        if MemberPayment.objects.filter(
            team=team,
            user=participant,
            status__in=[MemberPayment.Status.SUBMITTED, MemberPayment.Status.VERIFIED],
        ).exists():
            raise Conflict(
                "Cannot move a participant with a submitted or verified payment."
            )

        MemberPayment.objects.filter(team=team, user=participant).delete()
        team.member_2 = None
        team.team_size = 1
        team.save(update_fields=["member_2", "team_size", "updated_at"])

        target_team.member_2 = participant
        target_team.team_size = 2
        target_team.save(update_fields=["member_2", "team_size", "updated_at"])
        try:
            handle_joiner_payment(target_team, participant)
        except PaymentStateError:
            pass

        record_audit(
            actor,
            "PARTICIPANT_UPDATED",
            target_team=target_team,
            target_user=participant,
            changes={"moved_from_team_id": str(team.pk), "moved_to_team_id": str(target_team.pk)},
        )
        team = target_team

    role_in_team = "LEADER" if team.leader_id == participant.pk else "MEMBER_2"
    member_pay_map, _ = _payment_maps([team])
    score_totals, _ = _score_maps([team])
    return serialize_admin_participant(
        participant,
        team,
        role_in_team,
        member_pay_map.get((team.pk, participant.pk), "NOT_SUBMITTED"),
        team_score=float(score_totals.get(team.pk, Decimal("0"))),
    )


@transaction.atomic
def admin_remove_participant(team_id, user_id, actor):
    team = (
        lock_for_update(
            Team.objects.select_related("event", "leader", "member_2")
        )
        .filter(pk=team_id)
        .first()
    )
    if team is None:
        raise NotFound("Team not found.")

    if user_id not in {team.leader_id, team.member_2_id}:
        raise NotFound("Participant does not belong to this team.")

    if user_id == team.leader_id:
        raise Conflict(
            "Cannot remove the team leader. Teams require a leader; remove the second member or delete the team instead."
        )

    participant = team.member_2
    payments = MemberPayment.objects.filter(team=team, user=participant)
    if payments.filter(
        status__in=[MemberPayment.Status.SUBMITTED, MemberPayment.Status.VERIFIED]
    ).exists():
        raise Conflict(
            "Cannot remove a participant who already has a submitted or verified payment."
        )

    payments.delete()

    leader_payment = (
        MemberPayment.objects.filter(
            team=team,
            user=team.leader,
            payment_type=PaymentConfig.PaymentType.PAIR_TOTAL,
            status=MemberPayment.Status.NOT_SUBMITTED,
        )
        .order_by("-created_at")
        .first()
    )
    if leader_payment is not None:
        try:
            solo_cfg = get_payment_config(team.event, PaymentConfig.PaymentType.SOLO)
            leader_payment.payment_type = PaymentConfig.PaymentType.SOLO
            leader_payment.amount_paise = solo_cfg.amount_paise
            leader_payment.proof_amount_paise = solo_cfg.amount_paise
            leader_payment.save(
                update_fields=["payment_type", "amount_paise", "proof_amount_paise", "updated_at"]
            )
        except PaymentStateError:
            pass

    team.member_2 = None
    team.team_size = 1
    team.save(update_fields=["member_2", "team_size", "updated_at"])

    still_in_other_team = (
        Team.objects.filter(leader_id=participant.pk).exists()
        or Team.objects.filter(member_2_id=participant.pk).exists()
    )
    if not still_in_other_team and participant.role == User.Role.PARTICIPANT:
        participant.role = User.Role.USER
        participant.save(update_fields=["role", "updated_at"])

    record_audit(
        actor,
        "PARTICIPANT_REMOVED",
        target_team=team,
        target_user=participant,
        changes={"removed_user_id": str(participant.pk), "usn": participant.usn},
    )
    return {
        "removed_participant_id": str(participant.pk),
        "team_id": str(team.pk),
        "team_size": team.team_size,
    }

"""Volunteer-scoped business logic enforcing strict assigned-team boundaries."""

from collections import defaultdict
from decimal import Decimal
import secrets

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from apps.common.admin_dashboard import ACTION_LABELS, _actor_name, _activity_detail, _relative_time
from apps.common.db_context import lock_for_update
from apps.common.exceptions import Conflict
from apps.common.models import AuditLog
from apps.common.services import record_audit
from apps.competition.models import Round, RoundCriteria
from apps.payments.models import MemberPayment, PaymentConfig
from apps.payments.services import PaymentStateError, get_payment_config, handle_joiner_payment
from apps.scores.models import Score
from apps.users.models import User

from .models import Team
from .services import _user_is_in_another_team


def get_assigned_team_or_403(team_id, volunteer):
    """Fetch a team by ID and enforce that ``volunteer`` is assigned to it."""
    try:
        team = Team.objects.select_related(
            "event", "leader", "member_2", "assigned_volunteer"
        ).get(pk=team_id)
    except Team.DoesNotExist as exc:
        raise NotFound("Team not found.") from exc

    if team.assigned_volunteer_id != getattr(volunteer, "pk", None):
        raise PermissionDenied("You are not assigned to manage this team.")
    return team


def _payment_maps(teams):
    """Build per-member and per-team payment status maps for a collection of teams."""
    team_ids = [t.pk for t in teams]
    if not team_ids:
        return {}, {}

    rows = MemberPayment.objects.filter(team_id__in=team_ids).order_by("-updated_at")
    member_map = {}
    rows_by_team = defaultdict(list)
    for row in rows:
        key = (row.team_id, row.user_id)
        if key not in member_map:
            member_map[key] = row.status
        rows_by_team[row.team_id].append(row.status)

    team_map = {}
    for team in teams:
        statuses = rows_by_team.get(team.pk, [])
        if not statuses:
            team_map[team.pk] = "NOT_SUBMITTED"
        elif all(s == MemberPayment.Status.VERIFIED for s in statuses):
            team_map[team.pk] = MemberPayment.Status.VERIFIED
        elif any(s == MemberPayment.Status.REJECTED for s in statuses):
            team_map[team.pk] = MemberPayment.Status.REJECTED
        elif any(s == MemberPayment.Status.SUBMITTED for s in statuses):
            team_map[team.pk] = MemberPayment.Status.SUBMITTED
        else:
            team_map[team.pk] = MemberPayment.Status.NOT_SUBMITTED

    return member_map, team_map


def _score_maps(teams):
    team_ids = [t.pk for t in teams]
    if not team_ids:
        return {}, {}
    totals = defaultdict(Decimal)
    counts = defaultdict(int)
    for row in Score.objects.filter(team_id__in=team_ids).only("team_id", "points"):
        totals[row.team_id] += Decimal(row.points or 0)
        counts[row.team_id] += 1
    return totals, counts


def _serialize_participant(user, team, role_in_team, payment_status):
    return {
        "id": str(user.pk),
        "team_id": str(team.pk),
        "team_name": team.name,
        "team_institution": team.institution,
        "team_approval_status": team.approval_status,
        "event_id": str(team.event_id),
        "event_title": team.event.title if team.event else None,
        "role_in_team": role_in_team,
        "full_name": user.full_name,
        "email": user.email,
        "usn": user.usn,
        "department": user.department,
        "contact_number": user.contact_number,
        "role": user.role,
        "payment_status": payment_status,
        "updated_at": user.updated_at.isoformat() if user.updated_at else None,
    }


def _serialize_team(team, member_payment_map, team_payment_map, score_totals, score_counts):
    leader_pay = member_payment_map.get((team.pk, team.leader_id), "NOT_SUBMITTED")
    leader_data = _serialize_participant(team.leader, team, "LEADER", leader_pay)
    member_2_data = None
    if team.member_2 is not None:
        m2_pay = member_payment_map.get((team.pk, team.member_2_id), "NOT_SUBMITTED")
        member_2_data = _serialize_participant(team.member_2, team, "MEMBER_2", m2_pay)

    return {
        "id": str(team.pk),
        "identifier": str(team.pk).split("-")[0].upper(),
        "event_id": str(team.event_id),
        "event_title": team.event.title if team.event else None,
        "event_venue": team.event.venue if team.event else None,
        "event_starts_at": (
            team.event.starts_at.isoformat() if team.event and team.event.starts_at else None
        ),
        "event_ends_at": (
            team.event.ends_at.isoformat() if team.event and team.event.ends_at else None
        ),
        "event_is_completed": bool(team.event.is_completed) if team.event else False,
        "name": team.name,
        "institution": team.institution,
        "team_size": team.team_size,
        "approval_status": team.approval_status,
        "payment_status": team_payment_map.get(team.pk, "NOT_SUBMITTED"),
        "total_score": float(score_totals.get(team.pk, Decimal("0"))),
        "scores_count": score_counts.get(team.pk, 0),
        "leader": leader_data,
        "member_2": member_2_data,
        "created_at": team.created_at.isoformat() if team.created_at else None,
        "updated_at": team.updated_at.isoformat() if team.updated_at else None,
    }


def _serialize_rounds_for_events(event_ids):
    if not event_ids:
        return []
    rounds = (
        Round.objects.filter(event_id__in=event_ids, status=Round.Status.PUBLISHED)
        .select_related("event")
        .order_by("event_id", "sequence")
    )
    criteria_by_round = defaultdict(list)
    for c in RoundCriteria.objects.filter(round__in=rounds, is_active=True).order_by(
        "sort_order", "label"
    ):
        criteria_by_round[c.round_id].append(
            {
                "id": str(c.pk),
                "criterion_key": c.criterion_key,
                "label": c.label,
                "max_score": float(c.max_score),
                "weight": float(c.weight),
                "sort_order": c.sort_order,
            }
        )

    now = timezone.now()
    result = []
    for r in rounds:
        within_window = (not r.starts_at or now >= r.starts_at) and (
            not r.ends_at or now <= r.ends_at
        )
        result.append(
            {
                "id": str(r.pk),
                "event_id": str(r.event_id),
                "event_title": r.event.title if r.event else None,
                "name": r.name,
                "sequence": r.sequence,
                "description": r.description,
                "status": r.status,
                "is_scoring_open": bool(r.is_scoring_open),
                "can_score_now": bool(
                    r.status == Round.Status.PUBLISHED
                    and r.is_scoring_open
                    and within_window
                    and not (r.event and r.event.is_completed)
                ),
                "starts_at": r.starts_at.isoformat() if r.starts_at else None,
                "ends_at": r.ends_at.isoformat() if r.ends_at else None,
                "criteria": criteria_by_round.get(r.pk, []),
            }
        )
    return result


def serialize_score_item(score):
    if score.updated_by_user_id and score.updated_by_user:
        updated_by_name = score.updated_by_user.full_name
        updated_by_role = "Volunteer"
    elif score.updated_by_admin_id and score.updated_by_admin:
        updated_by_name = score.updated_by_admin.full_name or score.updated_by_admin.email
        updated_by_role = "Admin"
    elif score.awarded_by_id and score.awarded_by:
        updated_by_name = score.awarded_by.full_name or score.awarded_by.email
        updated_by_role = "Admin"
    else:
        updated_by_name = "System"
        updated_by_role = "System"

    return {
        "id": str(score.pk),
        "team_id": str(score.team_id),
        "team_name": score.team.name if score.team else None,
        "event_id": str(score.team.event_id) if score.team else None,
        "round_id": str(score.round_id),
        "round_name": score.round.name if score.round else None,
        "match_id": str(score.match_id) if score.match_id else None,
        "criterion_id": str(score.criterion_id),
        "criterion_key": score.criterion.criterion_key if score.criterion else None,
        "criterion_label": score.criterion.label if score.criterion else None,
        "max_score": float(score.criterion.max_score) if score.criterion else None,
        "points": float(score.points),
        "feedback": score.feedback or "",
        "updated_by_name": updated_by_name,
        "updated_by_role": updated_by_role,
        "created_at": score.created_at.isoformat() if score.created_at else None,
        "updated_at": score.updated_at.isoformat() if score.updated_at else None,
    }


def _serialize_activity_for_teams(team_ids, limit=10):
    if not team_ids:
        return []
    logs = AuditLog.objects.filter(target_team_id__in=team_ids).order_by("-created_at")[:limit]
    items = []
    for log in logs:
        label, tone = ACTION_LABELS.get(
            log.action, (log.action.replace("_", " ").title(), "neutral")
        )
        items.append(
            {
                "id": str(log.pk),
                "action": log.action,
                "title": label,
                "detail": _activity_detail(log),
                "time": _relative_time(log.created_at),
                "created_at": log.created_at.isoformat() if log.created_at else None,
                "tone": tone,
                "actor": _actor_name(log),
                "team_id": str(log.target_team_id) if log.target_team_id else None,
            }
        )
    return items


def get_volunteer_dashboard_data(volunteer):
    teams = list(
        Team.objects.filter(assigned_volunteer=volunteer)
        .select_related("event", "leader", "member_2", "assigned_volunteer")
        .order_by("name")
    )
    member_pay_map, team_pay_map = _payment_maps(teams)
    score_totals, score_counts = _score_maps(teams)

    serialized_teams = [
        _serialize_team(t, member_pay_map, team_pay_map, score_totals, score_counts)
        for t in teams
    ]

    participants = []
    for team in teams:
        participants.append(
            _serialize_participant(
                team.leader,
                team,
                "LEADER",
                member_pay_map.get((team.pk, team.leader_id), "NOT_SUBMITTED"),
            )
        )
        if team.member_2 is not None:
            participants.append(
                _serialize_participant(
                    team.member_2,
                    team,
                    "MEMBER_2",
                    member_pay_map.get((team.pk, team.member_2_id), "NOT_SUBMITTED"),
                )
            )

    recent_participants = sorted(
        participants,
        key=lambda p: p["updated_at"] or "",
        reverse=True,
    )[:8]

    event_ids = list({t.event_id for t in teams})
    team_ids = [t.pk for t in teams]
    rounds = _serialize_rounds_for_events(event_ids)
    total_scores_recorded = sum(score_counts.values())

    return {
        "stats": {
            "total_assigned_teams": len(teams),
            "total_participants": len(participants),
            "total_events": len(event_ids),
            "total_scores_recorded": total_scores_recorded,
            "active_rounds_count": sum(1 for r in rounds if r["can_score_now"]),
        },
        "assigned_teams": serialized_teams,
        "recent_participants": recent_participants,
        "recent_activity": _serialize_activity_for_teams(team_ids, limit=10),
        "rounds": rounds,
    }


def list_volunteer_teams(volunteer, *, search="", event_id=None, status_filter=""):
    queryset = Team.objects.filter(assigned_volunteer=volunteer).select_related(
        "event", "leader", "member_2", "assigned_volunteer"
    )
    if event_id:
        queryset = queryset.filter(event_id=event_id)
    if status_filter:
        queryset = queryset.filter(approval_status=status_filter)
    if search:
        queryset = queryset.filter(
            Q(name__icontains=search)
            | Q(institution__icontains=search)
            | Q(event__title__icontains=search)
            | Q(leader__full_name__icontains=search)
            | Q(leader__usn__icontains=search)
            | Q(member_2__full_name__icontains=search)
            | Q(member_2__usn__icontains=search)
        )
    teams = list(queryset.order_by("name"))
    member_pay_map, team_pay_map = _payment_maps(teams)
    score_totals, score_counts = _score_maps(teams)
    return [
        _serialize_team(t, member_pay_map, team_pay_map, score_totals, score_counts)
        for t in teams
    ]


def get_volunteer_team_detail(team_id, volunteer):
    team = get_assigned_team_or_403(team_id, volunteer)
    member_pay_map, team_pay_map = _payment_maps([team])
    score_totals, score_counts = _score_maps([team])
    team_payload = _serialize_team(
        team, member_pay_map, team_pay_map, score_totals, score_counts
    )

    participants = [team_payload["leader"]]
    if team_payload["member_2"]:
        participants.append(team_payload["member_2"])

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

    return {
        "team": team_payload,
        "participants": participants,
        "rounds": _serialize_rounds_for_events([team.event_id]),
        "scores": [serialize_score_item(s) for s in scores],
        "total_score": float(score_totals.get(team.pk, Decimal("0"))),
        "recent_activity": _serialize_activity_for_teams([team.pk], limit=15),
    }


@transaction.atomic
def volunteer_update_team(team_id, validated_data, volunteer):
    team = get_assigned_team_or_403(team_id, volunteer)
    changes = {}
    if "name" in validated_data:
        name = validated_data["name"]
        if (
            Team.objects.filter(event=team.event, name__iexact=name)
            .exclude(pk=team.pk)
            .exists()
        ):
            raise Conflict("A team with this name already exists for this event.")
        if team.name != name:
            changes["name"] = {"before": team.name, "after": name}
            team.name = name
    if "institution" in validated_data:
        institution = validated_data["institution"]
        if team.institution != institution:
            changes["institution"] = {"before": team.institution, "after": institution}
            team.institution = institution

    if changes:
        team.save(update_fields=["name", "institution", "updated_at"])
        record_audit(volunteer, "TEAM_UPDATED", target_team=team, changes=changes)

    member_pay_map, team_pay_map = _payment_maps([team])
    score_totals, score_counts = _score_maps([team])
    return _serialize_team(team, member_pay_map, team_pay_map, score_totals, score_counts)


def list_volunteer_participants(
    volunteer, *, team_id=None, search="", role_in_team="", payment_status=""
):
    if team_id:
        teams = [get_assigned_team_or_403(team_id, volunteer)]
    else:
        teams = list(
            Team.objects.filter(assigned_volunteer=volunteer)
            .select_related("event", "leader", "member_2", "assigned_volunteer")
            .order_by("name")
        )

    member_pay_map, _ = _payment_maps(teams)
    participants = []
    for team in teams:
        participants.append(
            _serialize_participant(
                team.leader,
                team,
                "LEADER",
                member_pay_map.get((team.pk, team.leader_id), "NOT_SUBMITTED"),
            )
        )
        if team.member_2 is not None:
            participants.append(
                _serialize_participant(
                    team.member_2,
                    team,
                    "MEMBER_2",
                    member_pay_map.get((team.pk, team.member_2_id), "NOT_SUBMITTED"),
                )
            )

    q = (search or "").strip().lower()
    role_filter = (role_in_team or "").strip().upper()
    pay_filter = (payment_status or "").strip().upper()

    filtered = []
    for p in participants:
        if role_filter and p["role_in_team"] != role_filter:
            continue
        if pay_filter and p["payment_status"] != pay_filter:
            continue
        if q:
            haystack = " ".join(
                [
                    p["id"],
                    p["full_name"] or "",
                    p["email"] or "",
                    p["usn"] or "",
                    p["department"] or "",
                    p["team_name"] or "",
                ]
            ).lower()
            if q not in haystack:
                continue
        filtered.append(p)
    return filtered


@transaction.atomic
def add_participant_to_assigned_team(team_id, validated_data, volunteer):
    team = get_assigned_team_or_403(team_id, volunteer)
    team = lock_for_update(
        Team.objects.select_related(
            "event", "leader", "member_2", "assigned_volunteer"
        )
    ).get(pk=team.pk)

    if team.team_size >= 2 or team.member_2_id is not None:
        raise Conflict("This team already has the maximum of 2 participants.")

    email = validated_data["email"]
    usn = validated_data["usn"]
    full_name = validated_data["full_name"]
    department = validated_data["department"]
    contact_number = validated_data["contact_number"]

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
            full_name=full_name,
            usn=usn,
            department=department,
            contact_number=contact_number,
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
        volunteer,
        "PARTICIPANT_ADDED",
        target_team=team,
        target_user=participant,
        changes={"usn": participant.usn, "email": participant.email},
    )

    member_pay_map, _ = _payment_maps([team])
    return _serialize_participant(
        participant,
        team,
        "MEMBER_2",
        member_pay_map.get((team.pk, participant.pk), "NOT_SUBMITTED"),
    )


@transaction.atomic
def update_assigned_participant(user_id, validated_data, volunteer):
    team_id = validated_data.get("team_id")
    if team_id:
        team = get_assigned_team_or_403(team_id, volunteer)
        if user_id not in {team.leader_id, team.member_2_id}:
            raise NotFound("Participant does not belong to this team.")
    else:
        team = (
            Team.objects.filter(assigned_volunteer=volunteer)
            .filter(Q(leader_id=user_id) | Q(member_2_id=user_id))
            .select_related("event", "leader", "member_2")
            .first()
        )
        if team is None:
            raise PermissionDenied(
                "You are not authorized to manage this participant."
            )

    participant = User.objects.select_for_update().get(pk=user_id)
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
            volunteer,
            "PARTICIPANT_UPDATED",
            target_team=team,
            target_user=participant,
            changes=changes,
        )

    role_in_team = "LEADER" if team.leader_id == participant.pk else "MEMBER_2"
    member_pay_map, _ = _payment_maps([team])
    return _serialize_participant(
        participant,
        team,
        role_in_team,
        member_pay_map.get((team.pk, participant.pk), "NOT_SUBMITTED"),
    )


@transaction.atomic
def delete_assigned_participant(team_id, user_id, volunteer):
    team = get_assigned_team_or_403(team_id, volunteer)
    team = lock_for_update(
        Team.objects.select_related("event", "leader", "member_2")
    ).get(pk=team.pk)

    if user_id not in {team.leader_id, team.member_2_id}:
        raise NotFound("Participant does not belong to this team.")

    if user_id == team.leader_id:
        raise Conflict(
            "Cannot remove the team leader. Teams require a leader; edit their details or remove the second member instead."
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

    # Revert unpaid PAIR_TOTAL leader obligation back to SOLO if possible.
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
        volunteer,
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

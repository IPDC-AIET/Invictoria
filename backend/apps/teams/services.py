"""Canonical team business logic with explicit ownership and event boundaries."""

import secrets
import uuid

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from apps.common.exceptions import Conflict
from apps.common.permissions import is_admin, is_volunteer
from apps.common.services import notify_team_members, notify_user, record_audit
from apps.competition.models import Event
from apps.users.admin_models import Admin
from apps.users.models import User

from .models import Team, TeamJoinRequest


def get_event(event_id):
    try:
        return Event.objects.get(pk=event_id)
    except Event.DoesNotExist as exc:
        raise NotFound("Event not found.") from exc


def ensure_registration_open(event):
    if not event.registration_is_open:
        raise Conflict("Registration is closed for this event.")


def get_team_for_user(user, event_id=None):
    if not user or not getattr(user, "is_authenticated", False):
        return None
    queryset = Team.objects.filter(leader_id=user.pk) | Team.objects.filter(member_2_id=user.pk)
    if event_id is not None:
        queryset = queryset.filter(event_id=event_id)
    return queryset.distinct().order_by("-created_at").first()


def get_my_team(user, event_id=None):
    team = get_team_for_user(user, event_id)
    if team is None:
        raise NotFound("You are not a member of a team for this event.")
    return team


def _user_is_in_another_team(user_id, event_id, exclude_team_id=None):
    queryset = Team.objects.filter(event_id=event_id).filter(
        models_leader_or_member(user_id)
    )
    if exclude_team_id is not None:
        queryset = queryset.exclude(pk=exclude_team_id)
    return queryset.exists()


def models_leader_or_member(user_id):
    from django.db.models import Q

    return Q(leader_id=user_id) | Q(member_2_id=user_id)


def _member_user(email, leader, *, member_name="", member_usn=""):
    member = User.objects.filter(email__iexact=email).first()
    if member is None:
        if Admin.objects.filter(email__iexact=email).exists():
            raise ValidationError(
                {"member_email": "An administrator email cannot be added as a team member."}
            )
        cleaned_usn = (member_usn or "").strip().upper()
        if cleaned_usn:
            existing_by_usn = User.objects.filter(usn__iexact=cleaned_usn).first()
            if existing_by_usn is not None:
                if existing_by_usn.pk == leader.pk:
                    raise ValidationError(
                        {"member_usn": "Your teammate's USN cannot be the same as yours."}
                    )
                raise ValidationError(
                    {
                        "member_email": (
                            f"USN {cleaned_usn} is already registered under a different email. "
                            "Ask your teammate for their registered email."
                        )
                    }
                )
        cleaned_name = (member_name or "").strip() or email.split("@", 1)[0][:120]
        member = User.objects.create_user(
            email=email,
            password=secrets.token_urlsafe(18),
            full_name=cleaned_name[:120],
            usn=cleaned_usn or f"PEND-{uuid.uuid4().hex[:8].upper()}",
            department=(getattr(leader, "department", "") or "").strip() or "General",
            contact_number="0000000000",
            role=User.Role.PARTICIPANT,
        )
        member._auto_provisioned = True
        return member

    if not member.is_active:
        raise ValidationError({"member_email": "That user account is inactive."})
    if member.pk == leader.pk:
        raise ValidationError({"member_email": "The leader cannot also be the second member."})
    if member.role == User.Role.VOLUNTEER:
        raise ValidationError({"member_email": "A volunteer cannot be a team member."})
    return member


@transaction.atomic
def register_team(validated_data, actor):
    """Create a canonical 1–2 member team owned by the authenticated user."""
    if getattr(actor, "role", None) == User.Role.VOLUNTEER:
        raise PermissionDenied("A volunteer cannot register as a participant.")
    event_id = validated_data.get("event_id")
    if event_id:
        event = get_event(event_id)
    else:
        # The client may not have been able to resolve the event id (cold
        # start, flaky network). Fall back to the server's active event so a
        # fully filled registration form is not lost.
        from apps.payments.services import current_event

        event = current_event()
    ensure_registration_open(event)

    if _user_is_in_another_team(actor.pk, event.pk):
        raise Conflict("You already belong to a team for this event.")

    name = validated_data["name"].strip()
    if Team.objects.filter(event=event, name__iexact=name).exists():
        raise Conflict("A team with this name already exists for this event.")

    member = None
    if validated_data["team_size"] == 2:
        member = _member_user(
            validated_data["member_email"],
            actor,
            member_name=validated_data.get("member_name", ""),
            member_usn=validated_data.get("member_usn", ""),
        )
        if _user_is_in_another_team(member.pk, event.pk):
            raise Conflict("The second member already belongs to a team for this event.")

    team = Team.objects.create(
        event=event,
        name=name,
        institution=validated_data["institution"].strip(),
        team_size=validated_data["team_size"],
        leader=actor,
        member_2=member,
    )

    if member is not None and getattr(member, "_auto_provisioned", False):
        record_audit(
            actor,
            "PARTICIPANT_PROVISIONED",
            target_user=member,
            target_team=team,
            changes={"email": member.email, "usn": member.usn},
        )

    for user in (actor, member):
        if user is not None and user.role != User.Role.PARTICIPANT:
            user.role = User.Role.PARTICIPANT
            user.save(update_fields=["role", "updated_at"])
            record_audit(
                actor,
                "ROLE_PROMOTION",
                target_user=user,
                target_team=team,
                changes={"role": User.Role.PARTICIPANT},
            )
            notify_user(
                user,
                notification_type="ROLE_PROMOTION",
                title="Participant role assigned",
                body="Your account can now take part in the competition.",
                event=event,
                related_id=team.pk,
            )

    from apps.payments.services import ensure_payment_rows_for_team

    ensure_payment_rows_for_team(team)
    record_audit(actor, "TEAM_CREATED", target_team=team, changes={"event_id": str(event.pk)})
    notify_team_members(
        team,
        notification_type="SYSTEM",
        title="Team registered",
        body=f"Team {team.name} was registered. Upload the payment proof to continue.",
        event=event,
    )
    return team


@transaction.atomic
def update_my_team(actor, validated_data):
    team = get_my_team(actor, validated_data.get("event_id"))
    if team.leader_id != actor.pk and not is_admin(actor):
        raise PermissionDenied("Only the team leader may edit the team profile.")
    if not team.event.registration_is_open and not is_admin(actor):
        raise Conflict("The team profile is locked after registration closes.")

    changes = {}
    for field in ("name", "institution"):
        if field in validated_data:
            changes[field] = validated_data[field]
            setattr(team, field, validated_data[field])
    if "name" in changes and Team.objects.filter(
        event=team.event, name__iexact=changes["name"]
    ).exclude(pk=team.pk).exists():
        raise Conflict("A team with this name already exists for this event.")

    team.save(update_fields=list(changes) + ["updated_at"])
    record_audit(actor, "TEAM_UPDATED", target_team=team, changes=changes)
    return team


@transaction.atomic
def admin_update_status(team, status_value, actor):
    if team.approval_status == status_value:
        return team
    team.approval_status = status_value
    team.reviewed_at = timezone.now()
    team.reviewed_by_id = actor.pk if is_admin(actor) else None
    team.save(update_fields=["approval_status", "reviewed_at", "reviewed_by", "updated_at"])
    record_audit(
        actor,
        "TEAM_APPROVAL_CHANGED",
        target_team=team,
        changes={"approval_status": status_value},
    )
    notify_team_members(
        team,
        notification_type="SYSTEM",
        title=f"Team {status_value.lower()}",
        body=f"Team {team.name} was {status_value.lower()} by an administrator.",
        event=team.event,
    )
    if status_value == Team.ApprovalStatus.APPROVED:
        from apps.common.certificates import maybe_issue_participation_certificates

        maybe_issue_participation_certificates(team)
    return team


@transaction.atomic
def assign_volunteer(team, volunteer_id, actor):
    if volunteer_id is None:
        previous = team.assigned_volunteer
        if previous is None:
            return team
        team.assigned_volunteer = None
        team.save(update_fields=["assigned_volunteer", "updated_at"])
        record_audit(
            actor,
            "VOLUNTEER_UNASSIGNED",
            target_team=team,
            target_user=previous,
            changes={"previous_volunteer_id": str(previous.pk)},
        )
        notify_user(
            previous,
            notification_type="VOLUNTEER_ASSIGNMENT",
            title="Team assignment removed",
            body=f"You were unassigned from team {team.name}.",
            event=team.event,
            related_id=team.pk,
        )
        return team

    try:
        volunteer = User.objects.get(pk=volunteer_id)
    except User.DoesNotExist as exc:
        raise ValidationError({"volunteer_id": "Volunteer not found."}) from exc
    if volunteer.role != User.Role.VOLUNTEER:
        raise ValidationError({"volunteer_id": "The selected user is not a volunteer."})
    if not volunteer.is_active:
        raise ValidationError({"volunteer_id": "The selected volunteer account is inactive."})
    if volunteer.pk in {team.leader_id, team.member_2_id}:
        raise Conflict("A team member cannot be assigned as the volunteer for their own team.")

    previous_id = team.assigned_volunteer_id
    team.assigned_volunteer = volunteer
    team.save(update_fields=["assigned_volunteer", "updated_at"])
    record_audit(
        actor,
        "VOLUNTEER_ASSIGNED",
        target_team=team,
        target_user=volunteer,
        changes={
            "volunteer_id": str(volunteer.pk),
            "previous_volunteer_id": str(previous_id) if previous_id else None,
        },
    )
    notify_user(
        volunteer,
        notification_type="VOLUNTEER_ASSIGNMENT",
        title="Team assigned to you",
        body=f"You were assigned to team {team.name}.",
        event=team.event,
        related_id=team.pk,
    )
    return team


@transaction.atomic
def bulk_assign_volunteer(volunteer_id, assign_team_ids, unassign_team_ids, actor):
    try:
        volunteer = User.objects.get(pk=volunteer_id)
    except User.DoesNotExist as exc:
        raise NotFound("Volunteer not found.") from exc
    if volunteer.role != User.Role.VOLUNTEER:
        raise ValidationError({"volunteer_id": "The selected user is not a volunteer."})
    if not volunteer.is_active:
        raise ValidationError({"volunteer_id": "The selected volunteer account is inactive."})

    assign_ids = list(dict.fromkeys(assign_team_ids or []))
    unassign_ids = [tid for tid in dict.fromkeys(unassign_team_ids or []) if tid not in set(assign_ids)]

    updated_teams = []
    if unassign_ids:
        teams_to_unassign = Team.objects.select_for_update().filter(
            pk__in=unassign_ids, assigned_volunteer=volunteer
        )
        for team in teams_to_unassign:
            updated_teams.append(assign_volunteer(team, None, actor))

    if assign_ids:
        teams_by_id = {
            t.pk: t for t in Team.objects.select_for_update().filter(pk__in=assign_ids)
        }
        missing = [str(tid) for tid in assign_ids if tid not in teams_by_id]
        if missing:
            raise ValidationError({"assign_team_ids": f"Unknown team ID(s): {', '.join(missing)}."})
        for tid in assign_ids:
            team = teams_by_id[tid]
            if team.assigned_volunteer_id != volunteer.pk:
                updated_teams.append(assign_volunteer(team, volunteer.pk, actor))

    return Team.objects.filter(assigned_volunteer=volunteer).select_related(
        "event", "leader", "member_2", "assigned_volunteer"
    )


@transaction.atomic
def create_join_request(team, actor):
    if getattr(actor, "role", None) == User.Role.VOLUNTEER:
        raise PermissionDenied("A volunteer cannot register as a participant.")
    if team.leader_id == actor.pk or team.member_2_id == actor.pk:
        raise Conflict("You are already a member of this team.")
    if team.team_size >= 2 or team.member_2_id is not None:
        raise Conflict("This team is already full.")
    ensure_registration_open(team.event)
    if _user_is_in_another_team(actor.pk, team.event_id):
        raise Conflict("You already belong to a team for this event.")
    if TeamJoinRequest.objects.filter(
        team=team, requester=actor, status=TeamJoinRequest.Status.PENDING
    ).exists():
        raise Conflict("A join request is already pending for this team.")

    request_obj = TeamJoinRequest.objects.create(
        team=team, event=team.event, requester=actor
    )
    if actor.role != User.Role.PARTICIPANT:
        actor.role = User.Role.PARTICIPANT
        actor.save(update_fields=["role", "updated_at"])
        record_audit(
            actor,
            "ROLE_PROMOTION",
            target_user=actor,
            target_team=team,
            changes={"role": User.Role.PARTICIPANT},
        )
    record_audit(actor, "JOIN_REQUEST_CREATED", target_team=team, target_user=actor)
    notify_user(
        team.leader,
        notification_type="JOIN_REQUEST",
        title="New join request",
        body=f"{actor.full_name} asked to join team {team.name}.",
        event=team.event,
        related_id=request_obj.pk,
    )
    return request_obj


@transaction.atomic
def create_join_request_by_name(team_name, actor, event_id=None):
    """Look up an existing solo team by name for the target event and request to join."""
    if event_id is not None:
        event = get_event(event_id)
    else:
        from apps.payments.services import current_event

        event = current_event()
    team = (
        Team.objects.filter(event=event, name__iexact=team_name.strip())
        .select_related("event", "leader")
        .first()
    )
    if team is None:
        raise NotFound("No team found with that name for this event.")
    return create_join_request(team, actor)


def get_my_join_requests(actor, event_id=None):
    """Return join requests submitted by the authenticated user."""
    if (
        not actor
        or not getattr(actor, "is_authenticated", False)
        or isinstance(actor, Admin)
    ):
        return TeamJoinRequest.objects.none()
    queryset = (
        TeamJoinRequest.objects.filter(requester_id=actor.pk)
        .select_related("team", "team__leader", "requester")
        .order_by("-created_at")
    )
    if event_id is not None:
        queryset = queryset.filter(event_id=event_id)
    return queryset


@transaction.atomic
def review_join_request(request_obj, status_value, actor, rejection_reason=""):
    if request_obj.status != TeamJoinRequest.Status.PENDING:
        raise Conflict("This join request has already been reviewed.")
    if not (
        is_admin(actor)
        or is_volunteer(actor)
        or request_obj.team.leader_id == actor.pk
    ):
        raise PermissionDenied("You may not review this join request.")

    request_obj.status = status_value
    request_obj.reviewed_at = timezone.now()
    request_obj.rejection_reason = rejection_reason or None
    if is_admin(actor):
        request_obj.reviewed_by_user = None
    else:
        request_obj.reviewed_by_user = actor

    if status_value == TeamJoinRequest.Status.ACCEPTED:
        team = Team.objects.select_for_update().get(pk=request_obj.team_id)
        if team.team_size >= 2 or team.member_2_id is not None:
            raise Conflict("This team is already full.")
        ensure_registration_open(team.event)
        if _user_is_in_another_team(request_obj.requester_id, team.event_id):
            raise Conflict("The requester already belongs to a team for this event.")
        request_obj.accepted_at = timezone.now()

        # Reject competing pending requests (for this team or from the same
        # requester in this event) before member_2 is populated so PostgreSQL's
        # triggers never reject them on a full team / dual membership.
        from django.db.models import Q

        TeamJoinRequest.objects.filter(
            status=TeamJoinRequest.Status.PENDING
        ).filter(
            Q(team=team)
            | Q(requester_id=request_obj.requester_id, event_id=team.event_id)
        ).exclude(pk=request_obj.pk).update(
            status=TeamJoinRequest.Status.REJECTED,
            reviewed_at=timezone.now(),
            rejection_reason="Another request was accepted",
            updated_at=timezone.now(),
        )

        # Save the ACCEPTED status before updating teams.member_2 in Python:
        # PostgreSQL's BEFORE UPDATE trigger requires team.member_2_id IS NULL,
        # and its AFTER UPDATE trigger populates teams.member_2_id automatically.
        request_obj.save(
            update_fields=[
                "status",
                "reviewed_at",
                "reviewed_by_user",
                "accepted_at",
                "rejection_reason",
                "updated_at",
            ]
        )
        team.refresh_from_db()
        if team.member_2_id is None:
            team.member_2 = request_obj.requester
            team.team_size = 2
            team.save(update_fields=["member_2", "team_size", "updated_at"])

        from apps.payments.services import handle_joiner_payment

        handle_joiner_payment(team, request_obj.requester)
    else:
        request_obj.save(
            update_fields=[
                "status",
                "reviewed_at",
                "reviewed_by_user",
                "accepted_at",
                "rejection_reason",
                "updated_at",
            ]
        )
    record_audit(
        actor,
        "JOIN_REQUEST_REVIEWED",
        target_team=request_obj.team,
        target_user=request_obj.requester,
        changes={"status": status_value, "reason": rejection_reason},
    )
    notify_user(
        request_obj.requester,
        notification_type="JOIN_REQUEST",
        title=f"Join request {status_value.lower()}",
        body=(
            f"Your request to join {request_obj.team.name} was {status_value.lower()}."
        ),
        event=request_obj.team.event,
        related_id=request_obj.pk,
    )
    return request_obj

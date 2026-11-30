"""Shared audit and notification services.

Every state-changing admin/score/payment action should call ``record_audit`` so
the canonical ``audit_logs`` table has a complete, actor-aware trail.
"""

from django.db import transaction

from apps.users.admin_models import Admin

from .models import AuditLog, Notification


def _actor_fields(actor):
    if actor is None or not getattr(actor, "is_authenticated", False):
        return {}
    if isinstance(actor, Admin) or getattr(actor, "role", None) in {"ADMIN", "SUPER_ADMIN"}:
        admin_id = getattr(actor, "pk", None)
        return {"actor_admin_id": admin_id} if admin_id else {}
    user_id = getattr(actor, "pk", None)
    return {"actor_user_id": user_id} if user_id else {}


def record_audit(
    actor,
    action,
    *,
    target_team=None,
    target_user=None,
    target_team_id=None,
    target_user_id=None,
    changes=None,
):
    """Create one canonical audit row. Never raises for missing actor IDs.

    Uses raw UUID fields (not ForeignKey) because migration 006 intentionally
    drops all FK constraints from audit_logs to preserve rows after entity
    deletion. actor_source is set to 'DJANGO' to distinguish these writes from
    DB-trigger audit rows which use 'SESSION' (audit 11.4 / 15.5).
    """
    actor_fields = _actor_fields(actor)

    if isinstance(target_team, str):
        target_team_id = target_team
    elif target_team is not None:
        target_team_id = getattr(target_team, "pk", target_team_id)

    if isinstance(target_user, str):
        target_user_id = target_user
    elif target_user is not None:
        target_user_id = getattr(target_user, "pk", target_user_id)

    return AuditLog.objects.create(
        action=action,
        actor_source="DJANGO",
        target_team_id=target_team_id,
        target_user_id=target_user_id,
        changes_json=changes or {},
        **actor_fields,
    )


def notify_user(
    user,
    *,
    notification_type,
    title,
    body,
    event=None,
    event_id=None,
    related_id=None,
):
    """Create a canonical notification for one user."""
    if user is None:
        return None
    if event_id is None and event is not None:
        event_id = getattr(event, "pk", None)
    return Notification.objects.create(
        user_id=getattr(user, "pk", user),
        event_id=event_id,
        type=notification_type,
        title=title,
        body=body,
        related_id=related_id,
    )


def notify_team_members(
    team,
    *,
    notification_type,
    title,
    body,
    event=None,
    related_id=None,
):
    """Notify both canonical members of a team, de-duplicated."""
    from apps.users.models import User

    member_ids = {
        getattr(team, "leader_id", None),
        getattr(team, "member_2_id", None),
    }
    member_ids.discard(None)
    if not member_ids:
        return []
    if event is None:
        event_id = getattr(team, "event_id", None)
    else:
        event_id = getattr(event, "pk", None)

    created = []
    with transaction.atomic():
        for member_id in member_ids:
            user = User.objects.filter(pk=member_id).first()
            if user:
                created.append(
                    notify_user(
                        user,
                        notification_type=notification_type,
                        title=title,
                        body=body,
                        event_id=event_id,
                        related_id=related_id,
                    )
                )
    return created

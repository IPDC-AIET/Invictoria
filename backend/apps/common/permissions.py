"""Role-aware DRF permissions for the canonical Invictoria role model.

Canonical identities are split: ``users`` carry USER/PARTICIPANT/VOLUNTEER and
``admins`` carry ADMIN/SUPER_ADMIN. Both administrator roles can operate the
admin API; SUPER_ADMIN additionally retains the privileged super-admin checks.
"""

from rest_framework.permissions import BasePermission

ADMIN_ROLES = {"ADMIN", "SUPER_ADMIN"}


def is_admin(actor):
    """Allow an active canonical administrator carrying ADMIN or SUPER_ADMIN."""
    if actor is None or not getattr(actor, "is_authenticated", False):
        return False
    if getattr(actor, "role", None) not in ADMIN_ROLES:
        return False
    # reject inactive administrators; canonical admins carry `is_active`.
    if getattr(actor, "is_active", True) is False:
        return False
    return True


def is_super_admin(actor):
    """Allow only an active SUPER_ADMIN administrator."""
    if actor is None or not getattr(actor, "is_authenticated", False):
        return False
    if getattr(actor, "role", None) != "SUPER_ADMIN":
        return False
    if getattr(actor, "is_active", True) is False:
        return False
    return True


def is_volunteer(actor):
    if actor is None or not getattr(actor, "is_authenticated", False):
        return False
    return getattr(actor, "role", None) == "VOLUNTEER" and getattr(actor, "is_active", True)


def is_participant(actor):
    """Allow a registered user to enter the participant workflow.

    Registration creates a base ``USER``; team creation promotes that account to
    ``PARTICIPANT``. Volunteers and admins are intentionally excluded so a
    volunteer cannot register as a participant.
    """
    if actor is None or not getattr(actor, "is_authenticated", False):
        return False
    return getattr(actor, "role", None) in {"USER", "PARTICIPANT", "TEAM_USER"}


def is_team_member(actor, team):
    if team is None or actor is None:
        return False
    actor_id = getattr(actor, "pk", None)
    return actor_id in {
        getattr(team, "leader_id", None),
        getattr(team, "member_2_id", None),
    }


class IsAdmin(BasePermission):
    """Allow active ADMIN or SUPER_ADMIN administrator accounts."""
    message = "Administrator access is required."

    def has_permission(self, request, view):
        return is_admin(request.user)


class IsSuperAdmin(BasePermission):
    message = "Super administrator access is required."

    def has_permission(self, request, view):
        return is_super_admin(request.user)


class IsAdminOrVolunteer(BasePermission):
    message = "Administrator or volunteer access is required."

    def has_permission(self, request, view):
        return is_admin(request.user) or is_volunteer(request.user)


class IsVolunteer(BasePermission):
    message = "Volunteer access is required."

    def has_permission(self, request, view):
        return is_volunteer(request.user)


class IsParticipant(BasePermission):
    message = "A participant account is required."

    def has_permission(self, request, view):
        return is_participant(request.user)


class IsTeamUser(IsParticipant):
    """Backward-compatible alias used by older callers."""


class IsOwnerOrAdmin(BasePermission):
    message = "You do not own this resource."

    def has_object_permission(self, request, view, obj):
        if is_admin(request.user):
            return True
        owner = getattr(obj, "user", None) or getattr(obj, "requester", None)
        return owner is not None and owner == request.user


class IsTeamMemberOrAdmin(BasePermission):
    message = "Only members of this team may access it."

    def has_object_permission(self, request, view, obj):
        if is_admin(request.user):
            return True
        team = getattr(obj, "team", obj)
        return is_team_member(request.user, team)


class IsApprovedAndPaidTeam(BasePermission):
    """Gate team actions on canonical approval plus verified payment state."""

    message = "Team approval and verified payment are required."

    def has_permission(self, request, view):
        from apps.payments.services import PaymentStateError, get_user_payment_state

        if is_admin(request.user):
            return True
        if not is_participant(request.user):
            return False
        try:
            state = get_user_payment_state(request.user)
        except PaymentStateError:
            return False
        return state["team_approved"] and state["payment_verified"]

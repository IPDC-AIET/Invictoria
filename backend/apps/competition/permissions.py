"""Competition access rules backed by canonical team/payment state."""

from rest_framework.permissions import BasePermission

from apps.common.permissions import is_admin, is_participant, is_volunteer


def get_team_for_user(user, event_id=None):
    """Return the team led by or containing ``user`` for an optional event."""
    from apps.teams.models import Team

    if not user or not getattr(user, "is_authenticated", False):
        return None
    queryset = Team.objects.filter(leader_id=user.pk) | Team.objects.filter(member_2_id=user.pk)
    if event_id is not None:
        queryset = queryset.filter(event_id=event_id)
    return queryset.distinct().first()


def team_is_eligible(user, event_id=None):
    """One authoritative eligibility switch: approved team + verified payment."""
    if is_admin(user):
        return True
    if not is_participant(user):
        return False

    from apps.payments.services import PaymentStateError, get_user_payment_state

    team = get_team_for_user(user, event_id)
    if team is None:
        return False
    try:
        state = get_user_payment_state(user, event=team.event_id, team=team)
    except PaymentStateError:
        return False
    return state["team_approved"] and state["payment_verified"]


class IsEligibleTeamOrAdmin(BasePermission):
    message = "Team is not eligible to access this resource."

    def has_permission(self, request, view):
        user = request.user
        if is_admin(user) or is_volunteer(user):
            return True
        event_id = view.kwargs.get("event_id") or request.query_params.get("event_id")
        return team_is_eligible(user, event_id)

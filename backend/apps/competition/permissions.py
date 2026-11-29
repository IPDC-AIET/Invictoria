from rest_framework.permissions import BasePermission


def team_is_eligible(user):
    """
    Single switch for team eligibility checks.

    TODO: Once D2/D3 models land, enforce:
    - team approval status is APPROVED (backend/apps/teams/models.py)
    - payment status is PAID (backend/apps/payments/models.py)
    Read real field names from those models before enabling.
    """
    # Teams/payments models are currently stubs, so eligibility is temporarily open.
    return True


class IsEligibleTeamOrAdmin(BasePermission):
    """Admins always allowed; eligible TEAM_USERs allowed based on team/payment state."""

    message = "Team is not eligible to access this resource."

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return False

        if getattr(user, "role", None) == "ADMIN":
            return True

        if getattr(user, "role", None) == "TEAM_USER":
            return team_is_eligible(user)

        return False

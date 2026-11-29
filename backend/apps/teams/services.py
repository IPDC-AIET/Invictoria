"""Team business operations with explicit fail-closed ownership boundaries."""

from rest_framework.exceptions import APIException, PermissionDenied


class TeamOwnershipUnavailable(APIException):
    status_code = 503
    default_code = "team_ownership_unavailable"
    default_detail = (
        "Team operations are unavailable until the authenticated user-to-team "
        "ownership relationship is confirmed."
    )


class TeamUpdatePolicyUnavailable(APIException):
    status_code = 503
    default_code = "team_update_policy_unavailable"
    default_detail = (
        "Team profile updates are unavailable until ownership and the update "
        "policy are confirmed."
    )


def _require_team_user(authenticated_user):
    if not getattr(authenticated_user, "is_authenticated", False):
        raise PermissionDenied("An authenticated Team User is required.")
    if getattr(authenticated_user, "role", None) != "TEAM_USER":
        raise PermissionDenied("A Team User account is required.")


def register_team(validated_data, authenticated_user):
    """Fail closed; never create an unowned team."""
    _require_team_user(authenticated_user)
    raise TeamOwnershipUnavailable()


def get_my_team(authenticated_user):
    """Fail closed without querying by a guessed field or client-supplied ID."""
    _require_team_user(authenticated_user)
    raise TeamOwnershipUnavailable()


def update_my_team(authenticated_user, request_data):
    """Fail closed until both ownership and the update policy are available."""
    _require_team_user(authenticated_user)
    # Reuse the single ownership boundary. It currently raises before any query.
    get_my_team(authenticated_user)
    raise TeamUpdatePolicyUnavailable()

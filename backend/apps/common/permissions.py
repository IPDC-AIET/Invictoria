from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == "ADMIN")


class IsTeamUser(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == "TEAM_USER")


class IsOwnerOrAdmin(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.user.role == "ADMIN":
            return True
        return getattr(obj, "user", None) == request.user


class IsApprovedAndPaidTeam(BasePermission):
    """Gate team actions on both approval and payment.

    TODO (D1 + D2 + D3): Deny by default until the teams owner (D2) confirms
    the approval status field name and the payments owner (D3) confirms the
    payment status field name. Then look up request.user's team and check both
    statuses here instead of returning False.
    """

    def has_permission(self, request, view):
        # TODO: replace with the real approval + payment checks described above.
        return False

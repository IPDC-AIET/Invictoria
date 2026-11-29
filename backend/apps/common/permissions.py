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

    TODO (D1 + D2 + D3): Paid means the admin has approved the team's uploaded
    payment screenshot (manual payment). Approved means the team approval status
    is approved. Needs the approval status field from D2 (teams) and the payment
    status field from D3 (payments), and whether payment approval and team
    approval are separate (question open with the lead). Deny by default until
    those names and the separation question are resolved.
    """

    def has_permission(self, request, view):
        # TODO: replace with the real approval + payment checks in the docstring.
        return False

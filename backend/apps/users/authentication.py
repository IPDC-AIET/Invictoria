"""JWT authentication supporting both users and admins.

The token carries an ``actor_type`` claim so a token issued for an admin is
resolved from the canonical ``admins`` table instead of the normal users table.
"""

from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import AuthenticationFailed

from apps.common.db_context import set_postgres_actor

from .admin_models import Admin


class InvictoriaJWTAuthentication(JWTAuthentication):
    def authenticate(self, request):
        result = super().authenticate(request)
        if result is not None:
            set_postgres_actor(result[0])
        return result

    def get_user(self, validated_token):
        actor_type = validated_token.get("actor_type", "user")
        user_id = validated_token.get("user_id")

        if not user_id:
            raise AuthenticationFailed("Token contains no user identifier.")

        if actor_type == "admin":
            token_role = validated_token.get("role")
            if token_role not in {Admin.Role.ADMIN, Admin.Role.SUPER_ADMIN}:
                raise AuthenticationFailed("Only administrator tokens are permitted.")
            try:
                admin = Admin.objects.get(pk=user_id)
            except (Admin.DoesNotExist, ValueError, TypeError) as exc:
                raise AuthenticationFailed("Admin account not found.") from exc
            if not admin.is_active:
                raise AuthenticationFailed("Admin account is inactive.")
            if admin.role != token_role:
                raise AuthenticationFailed("Administrator role changed; please sign in again.")
            return admin

        return super().get_user(validated_token)

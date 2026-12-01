"""Authentication views for canonical users and admins."""

from django.apps import apps
from django.db import transaction
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle, UserRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.common.exceptions import Conflict
from apps.common.models import AuditLog
from apps.common.services import record_audit

from .admin_models import Admin
from .models import User
from .serializers import (
    PROFILE_EDIT_AUDIT_ACTION,
    AdminLoginSerializer,
    AdminSerializer,
    CustomTokenSerializer,
    InvictoriaTokenRefreshSerializer,
    LogoutSerializer,
    RegisterSerializer,
    UserProfileUpdateSerializer,
    UserSerializer,
)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle, UserRateThrottle, ScopedRateThrottle]
    throttle_scope = "auth"


class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle, UserRateThrottle, ScopedRateThrottle]
    throttle_scope = "auth"


class AdminLoginView(TokenObtainPairView):
    serializer_class = AdminLoginSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle, UserRateThrottle, ScopedRateThrottle]
    throttle_scope = "auth"


class RefreshView(TokenRefreshView):
    serializer_class = InvictoriaTokenRefreshSerializer
    permission_classes = [permissions.AllowAny]


class MeView(generics.RetrieveUpdateAPIView):
    def get_serializer_class(self):
        if isinstance(self.request.user, Admin):
            return AdminSerializer
        if self.request.method in ("PUT", "PATCH"):
            return UserProfileUpdateSerializer
        return UserSerializer

    def get_object(self):
        return self.request.user

    def update(self, request, *args, **kwargs):
        if isinstance(request.user, Admin):
            raise PermissionDenied("Admin profiles cannot be updated via this endpoint.")

        partial = kwargs.pop("partial", False)
        with transaction.atomic():
            locked_user = User.objects.select_for_update().get(pk=request.user.pk)
            if AuditLog.objects.filter(
                action=PROFILE_EDIT_AUDIT_ACTION, target_user_id=locked_user.pk
            ).exists():
                raise Conflict("Profile details can only be edited once.")

            before = {
                "full_name": locked_user.full_name,
                "usn": locked_user.usn,
                "department": locked_user.department,
                "contact_number": locked_user.contact_number,
            }
            serializer = self.get_serializer(
                locked_user, data=request.data, partial=partial
            )
            serializer.is_valid(raise_exception=True)
            updated_user = serializer.save()

            after = {
                "full_name": updated_user.full_name,
                "usn": updated_user.usn,
                "department": updated_user.department,
                "contact_number": updated_user.contact_number,
            }
            changes = {
                field: {"before": before[field], "after": after[field]}
                for field in before
                if before[field] != after[field]
            }
            record_audit(
                updated_user,
                PROFILE_EDIT_AUDIT_ACTION,
                target_user=updated_user,
                changes=changes,
            )

        return Response(UserSerializer(updated_user).data)


class LogoutView(APIView):
    # The refresh token itself is the credential being revoked; an access
    # token should not be required just to invalidate it.
    permission_classes = [permissions.AllowAny]

    @extend_schema(
        summary="Revoke a refresh token",
        request=LogoutSerializer,
        responses={204: OpenApiResponse(description="Refresh token revoked.")},
    )
    def post(self, request):
        refresh = request.data.get("refresh")
        if not refresh:
            raise ValidationError({"detail": "A refresh token is required."})
        try:
            token = RefreshToken(refresh)
            # The blacklist app is omitted from isolated test settings because its
            # data migration queries the database-owned users table before test
            # fixtures can create it.
            if apps.is_installed("rest_framework_simplejwt.token_blacklist"):
                token.blacklist()
        except (TokenError, TypeError, ValueError) as exc:
            raise ValidationError({"detail": "Invalid or expired refresh token."}) from exc
        return Response(status=204)

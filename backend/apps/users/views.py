"""Authentication views for canonical users and admins."""

from django.apps import apps
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import generics, permissions
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle, UserRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .admin_models import Admin
from .serializers import (
    AdminLoginSerializer,
    AdminSerializer,
    CustomTokenSerializer,
    InvictoriaTokenRefreshSerializer,
    LogoutSerializer,
    RegisterSerializer,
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


class MeView(generics.RetrieveAPIView):
    def get_serializer_class(self):
        if isinstance(self.request.user, Admin):
            return AdminSerializer
        return UserSerializer

    def get_object(self):
        return self.request.user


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

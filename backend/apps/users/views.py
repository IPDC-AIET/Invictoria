"""Authentication views for canonical users and admins."""

from django.apps import apps
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle, UserRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.common.exceptions import Conflict
from apps.common.models import AuditLog
from apps.common.permissions import IsAdmin
from apps.common.services import notify_user, record_audit

from .admin_models import Admin
from .models import User
from .serializers import (
    PROFILE_EDIT_AUDIT_ACTION,
    AdminLoginSerializer,
    AdminSerializer,
    AdminUserRoleUpdateSerializer,
    AdminUserSerializer,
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


class AdminUserListView(APIView):
    """Admin-only listing of registered users and volunteers."""

    permission_classes = [permissions.IsAuthenticated, IsAdmin]
    serializer_class = AdminUserSerializer

    @extend_schema(
        summary="List users and volunteers (ADMIN only)",
        tags=["Users"],
        responses={200: AdminUserSerializer(many=True)},
    )
    def get(self, request):
        queryset = User.objects.all().order_by("full_name", "email")
        role_filter = (request.query_params.get("role") or "").strip().upper()
        if role_filter:
            if role_filter not in set(User.Role.values):
                raise ValidationError({"role": "Invalid role filter."})
            queryset = queryset.filter(role=role_filter)

        search = (request.query_params.get("search") or "").strip()
        if search:
            queryset = queryset.filter(
                Q(full_name__icontains=search)
                | Q(email__icontains=search)
                | Q(usn__icontains=search)
                | Q(department__icontains=search)
            )

        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        serializer = AdminUserSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)


class AdminUserRoleUpdateView(APIView):
    """Admin-only user role transition (USER <-> VOLUNTEER) with conflict checks."""

    permission_classes = [permissions.IsAuthenticated, IsAdmin]
    serializer_class = AdminUserRoleUpdateSerializer

    @extend_schema(
        summary="Update a user's role (ADMIN only)",
        tags=["Users"],
        request=AdminUserRoleUpdateSerializer,
        responses={200: AdminUserSerializer},
    )
    def patch(self, request, pk):
        serializer = AdminUserRoleUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        next_role = serializer.validated_data["role"]

        with transaction.atomic():
            target_user = get_object_or_404(User.objects.select_for_update(), pk=pk)
            prev_role = target_user.role

            if prev_role == next_role:
                return Response(AdminUserSerializer(target_user).data)

            if (prev_role == User.Role.VOLUNTEER and next_role == User.Role.PARTICIPANT) or (
                prev_role == User.Role.PARTICIPANT and next_role == User.Role.VOLUNTEER
            ):
                raise Conflict(
                    "Illegal transition between PARTICIPANT and VOLUNTEER roles."
                )

            from apps.teams.models import Team, TeamJoinRequest

            if next_role == User.Role.VOLUNTEER:
                if not target_user.is_active:
                    raise ValidationError({"role": "Inactive users cannot become volunteers."})
                in_team = (
                    Team.objects.filter(leader_id=target_user.pk).exists()
                    or Team.objects.filter(member_2_id=target_user.pk).exists()
                )
                has_join_req = TeamJoinRequest.objects.filter(
                    requester_id=target_user.pk,
                    status__in=[
                        TeamJoinRequest.Status.PENDING,
                        TeamJoinRequest.Status.ACCEPTED,
                    ],
                ).exists()
                if in_team or has_join_req:
                    raise Conflict(
                        "A team member or pending join requester cannot become a volunteer."
                    )

            revoked_teams = []
            if prev_role == User.Role.VOLUNTEER and next_role != User.Role.VOLUNTEER:
                assigned_teams = list(
                    Team.objects.select_for_update().filter(assigned_volunteer_id=target_user.pk)
                )
                for team in assigned_teams:
                    team.assigned_volunteer = None
                    team.save(update_fields=["assigned_volunteer", "updated_at"])
                    revoked_teams.append(str(team.pk))
                    record_audit(
                        request.user,
                        "VOLUNTEER_UNASSIGNED",
                        target_team=team,
                        target_user=target_user,
                        changes={"reason": "Volunteer role revoked"},
                    )

            target_user.role = next_role
            target_user.save(update_fields=["role", "updated_at"])

            record_audit(
                request.user,
                "ROLE_PROMOTION",
                target_user=target_user,
                changes={
                    "previous_role": prev_role,
                    "role": next_role,
                    "revoked_team_ids": revoked_teams,
                },
            )
            notify_user(
                target_user,
                notification_type="ROLE_PROMOTION",
                title=(
                    "Volunteer role assigned"
                    if next_role == User.Role.VOLUNTEER
                    else "Account role updated"
                ),
                body=(
                    "You now have Volunteer access to manage assigned teams."
                    if next_role == User.Role.VOLUNTEER
                    else f"Your account role was updated to {next_role}."
                ),
            )

        return Response(AdminUserSerializer(target_user).data)

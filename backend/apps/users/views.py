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
from apps.common.models import AuditLog, Certificate, Notification
from apps.common.permissions import IsAdmin, IsSuperAdmin, is_super_admin
from apps.common.services import notify_user, record_audit

from .admin_models import Admin
from .models import User
from .serializers import (
    PROFILE_EDIT_AUDIT_ACTION,
    AdminLoginSerializer,
    AdminSerializer,
    AdminUserCreateSerializer,
    AdminUserRoleUpdateSerializer,
    AdminUserSerializer,
    AdminUserUpdateSerializer,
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
    """Admin-only listing and creation of registered users and volunteers."""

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

        status_filter = (request.query_params.get("is_active") or "").strip().lower()
        if status_filter in {"true", "1", "active"}:
            queryset = queryset.filter(is_active=True)
        elif status_filter in {"false", "0", "inactive"}:
            queryset = queryset.filter(is_active=False)
        elif status_filter:
            raise ValidationError({"is_active": "Invalid account status filter."})

        search = (request.query_params.get("search") or "").strip()
        if search:
            search_q = (
                Q(full_name__icontains=search)
                | Q(email__icontains=search)
                | Q(usn__icontains=search)
                | Q(department__icontains=search)
            )
            search_nodash = search.replace("-", "").lower()
            if 4 <= len(search_nodash) <= 32 and all(
                c in "0123456789abcdef" for c in search_nodash
            ):
                matching_ids = [
                    uid
                    for uid in queryset.values_list("pk", flat=True)
                    if search_nodash in str(uid).replace("-", "").lower()
                ]
                if matching_ids:
                    search_q |= Q(pk__in=matching_ids)
            queryset = queryset.filter(search_q)

        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        serializer = AdminUserSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)

    @extend_schema(
        summary="Create a user or volunteer account (ADMIN only)",
        tags=["Users"],
        request=AdminUserCreateSerializer,
        responses={201: AdminUserSerializer},
    )
    def post(self, request):
        serializer = AdminUserCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            user = serializer.save()
            record_audit(
                request.user,
                "USER_CREATED",
                target_user=user,
                changes={
                    "email": user.email,
                    "usn": user.usn,
                    "role": user.role,
                    "is_active": user.is_active,
                },
            )
        return Response(AdminUserSerializer(user).data, status=201)


class AdminUserDetailView(APIView):
    """Admin-only view, edit, deactivate, or safe delete for a user account."""

    permission_classes = [permissions.IsAuthenticated, IsAdmin]
    serializer_class = AdminUserSerializer

    @extend_schema(
        summary="Get user details (ADMIN only)",
        tags=["Users"],
        responses={200: AdminUserSerializer},
    )
    def get(self, request, pk):
        user = get_object_or_404(User, pk=pk)
        payload = AdminUserSerializer(user).data
        from apps.common.admin_dashboard import ACTION_LABELS, _actor_name, _activity_detail, _relative_time
        from apps.teams.models import Team

        led_or_member = (
            Team.objects.filter(Q(leader_id=user.pk) | Q(member_2_id=user.pk))
            .select_related("event", "assigned_volunteer")
            .order_by("-created_at")
        )
        payload["teams"] = [
            {
                "id": str(t.pk),
                "name": t.name,
                "institution": t.institution,
                "event_id": str(t.event_id),
                "event_title": t.event.title if t.event else None,
                "approval_status": t.approval_status,
                "role_in_team": "LEADER" if t.leader_id == user.pk else "MEMBER_2",
            }
            for t in led_or_member
        ]
        logs = AuditLog.objects.filter(
            Q(target_user_id=user.pk) | Q(actor_user_id=user.pk)
        ).order_by("-created_at")[:15]
        if payload.get("assigned_teams"):
            assign_logs = AuditLog.objects.filter(
                action="VOLUNTEER_ASSIGNED", target_user_id=user.pk
            ).order_by("-created_at")
            assigned_at_map = {}
            for al in assign_logs:
                if al.target_team_id and str(al.target_team_id) not in assigned_at_map:
                    assigned_at_map[str(al.target_team_id)] = (
                        al.created_at.isoformat() if al.created_at else None
                    )
            for t_item in payload["assigned_teams"]:
                t_item["assigned_at"] = assigned_at_map.get(t_item["id"])
        payload["recent_activity"] = [
            {
                "id": str(log.pk),
                "action": log.action,
                "title": ACTION_LABELS.get(
                    log.action, (log.action.replace("_", " ").title(), "neutral")
                )[0],
                "detail": _activity_detail(log),
                "time": _relative_time(log.created_at),
                "created_at": log.created_at.isoformat() if log.created_at else None,
                "actor": _actor_name(log),
            }
            for log in logs
        ]
        return Response(payload)

    @extend_schema(
        summary="Update user profile or active status (ADMIN only)",
        tags=["Users"],
        request=AdminUserUpdateSerializer,
        responses={200: AdminUserSerializer},
    )
    def patch(self, request, pk):
        with transaction.atomic():
            target_user = get_object_or_404(User.objects.select_for_update(), pk=pk)
            serializer = AdminUserUpdateSerializer(
                target_user, data=request.data, partial=True
            )
            serializer.is_valid(raise_exception=True)

            changes = {}
            for field, new_val in serializer.validated_data.items():
                old_val = getattr(target_user, field)
                if old_val != new_val:
                    changes[field] = {"before": old_val, "after": new_val}
                    setattr(target_user, field, new_val)

            if changes:
                target_user.save()

                revoked_team_ids = []
                if (
                    "is_active" in changes
                    and not target_user.is_active
                    and target_user.role == User.Role.VOLUNTEER
                ):
                    from apps.teams.models import Team

                    assigned = list(
                        Team.objects.select_for_update().filter(
                            assigned_volunteer_id=target_user.pk
                        )
                    )
                    for team in assigned:
                        team.assigned_volunteer = None
                        team.save(update_fields=["assigned_volunteer", "updated_at"])
                        revoked_team_ids.append(str(team.pk))
                        record_audit(
                            request.user,
                            "VOLUNTEER_UNASSIGNED",
                            target_team=team,
                            target_user=target_user,
                            changes={"reason": "Volunteer account deactivated"},
                        )

                action = (
                    "USER_STATUS_CHANGED"
                    if "is_active" in changes and len(changes) == 1
                    else "USER_UPDATED"
                )
                audit_changes = dict(changes)
                if revoked_team_ids:
                    audit_changes["revoked_team_ids"] = revoked_team_ids
                record_audit(
                    request.user,
                    action,
                    target_user=target_user,
                    changes=audit_changes,
                )

        return Response(AdminUserSerializer(target_user).data)

    @extend_schema(
        summary="Safely delete a user account with no restricting relationships (ADMIN only)",
        tags=["Users"],
        responses={204: OpenApiResponse(description="User deleted")},
    )
    def delete(self, request, pk):
        from rest_framework.exceptions import PermissionDenied

        from apps.competition.models import Match
        from apps.payments.models import MemberPayment
        from apps.scores.models import Score
        from apps.teams.models import Team, TeamJoinRequest

        force = request.query_params.get("force", "").strip().lower() in {"1", "true", "yes"}
        if force and not is_super_admin(request.user):
            raise PermissionDenied("Only a SUPER_ADMIN can force-delete a user with linked records.")

        with transaction.atomic():
            target_user = get_object_or_404(User.objects.select_for_update(), pk=pk)

            if not force:
                if Team.objects.filter(leader_id=target_user.pk).exists():
                    raise Conflict(
                        "Cannot delete a user who leads a team. Deactivate the account or delete/reassign the team first."
                    )
                if Team.objects.filter(member_2_id=target_user.pk).exists():
                    raise Conflict(
                        "Cannot delete a user who belongs to a team. Remove them from their team or deactivate the account instead."
                    )
                if MemberPayment.objects.filter(
                    Q(user_id=target_user.pk) | Q(proof_owner_id=target_user.pk)
                ).exists():
                    raise Conflict(
                        "Cannot delete a user with payment records. Deactivate the account instead."
                    )
                if Certificate.objects.filter(user_id=target_user.pk).exists():
                    raise Conflict(
                        "Cannot delete a user with issued certificates. Deactivate the account instead."
                    )
            else:
                led_team_ids = list(
                    Team.objects.filter(leader_id=target_user.pk).values_list("pk", flat=True)
                )
                if led_team_ids:
                    Score.objects.filter(team_id__in=led_team_ids).delete()
                    Certificate.objects.filter(team_id__in=led_team_ids).delete()
                    MemberPayment.objects.filter(team_id__in=led_team_ids).delete()
                    TeamJoinRequest.objects.filter(team_id__in=led_team_ids).delete()
                    Match.objects.filter(
                        Q(team_a_id__in=led_team_ids)
                        | Q(team_b_id__in=led_team_ids)
                        | Q(winner_team_id__in=led_team_ids)
                    ).delete()
                    Team.objects.filter(pk__in=led_team_ids).delete()

                for member_team in Team.objects.select_for_update().filter(
                    member_2_id=target_user.pk
                ):
                    member_team.member_2 = None
                    member_team.team_size = 1
                    member_team.save(update_fields=["member_2", "team_size", "updated_at"])

                MemberPayment.objects.filter(
                    Q(user_id=target_user.pk) | Q(proof_owner_id=target_user.pk)
                ).delete()
                Certificate.objects.filter(user_id=target_user.pk).delete()

            if target_user.role == User.Role.VOLUNTEER:
                assigned = list(
                    Team.objects.select_for_update().filter(
                        assigned_volunteer_id=target_user.pk
                    )
                )
                for team in assigned:
                    team.assigned_volunteer = None
                    team.save(update_fields=["assigned_volunteer", "updated_at"])
                    record_audit(
                        request.user,
                        "VOLUNTEER_UNASSIGNED",
                        target_team=team,
                        target_user=target_user,
                        changes={"reason": "Volunteer account deleted"},
                    )

            TeamJoinRequest.objects.filter(requester_id=target_user.pk).delete()
            Notification.objects.filter(user_id=target_user.pk).delete()

            record_audit(
                request.user,
                "USER_FORCE_DELETED" if force else "USER_DELETED",
                target_user_id=target_user.pk,
                changes={
                    "email": target_user.email,
                    "usn": target_user.usn,
                    "full_name": target_user.full_name,
                    "role": target_user.role,
                },
            )
            from django.db import connection

            existing_tables = set(connection.introspection.table_names())
            if "token_blacklist_outstandingtoken" in existing_tables:
                from rest_framework_simplejwt.token_blacklist.models import (
                    BlacklistedToken,
                    OutstandingToken,
                )

                BlacklistedToken.objects.filter(token__user_id=target_user.pk).delete()
                OutstandingToken.objects.filter(user_id=target_user.pk).delete()
            if "django_admin_log" in existing_tables:
                from django.contrib.admin.models import LogEntry

                LogEntry.objects.filter(user_id=target_user.pk).delete()

            # The production database is owned outside Django and may not have
            # every Django contrib table in all environments. Clean up any
            # present JWT/admin-log FK rows above, then delete the row directly.
            deleted_count = User.objects.filter(pk=target_user.pk)._raw_delete(
                using=target_user._state.db or "default"
            )
            if deleted_count != 1:
                raise Conflict("User could not be deleted because it no longer exists.")

        return Response(status=204)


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

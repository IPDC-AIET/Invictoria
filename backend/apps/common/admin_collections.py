"""Certificates and Notifications endpoints for SUPER_ADMIN and users."""

from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import serializers, status
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.certificates import (
    issue_certificates_for_completed_event,
    maybe_issue_participation_certificates,
)
from apps.common.exceptions import Conflict
from apps.common.models import Certificate, Notification
from apps.common.permissions import IsAdmin
from apps.competition.models import Event
from apps.teams.models import Team
from apps.users.admin_models import Admin


def _serialize_certificate(cert: Certificate) -> dict:
    return {
        "id": str(cert.pk),
        "verification_code": cert.verification_code,
        "achievement_label": cert.achievement_label,
        "issued_at": cert.issued_at.isoformat() if cert.issued_at else None,
        "created_at": cert.created_at.isoformat() if cert.created_at else None,
        "updated_at": cert.updated_at.isoformat() if cert.updated_at else None,
        "user": {
            "id": str(cert.user_id),
            "full_name": cert.user.full_name,
            "email": cert.user.email,
            "usn": cert.user.usn,
            "department": cert.user.department,
        }
        if cert.user_id
        else None,
        "team": {
            "id": str(cert.team_id),
            "name": cert.team.name,
            "institution": cert.team.institution,
            "approval_status": cert.team.approval_status,
        }
        if cert.team_id
        else None,
        "event": {
            "id": str(cert.event_id),
            "title": cert.event.title,
            "is_completed": cert.event.is_completed,
        }
        if cert.event_id
        else None,
    }


def _serialize_verification_payload(code: str, cert: Certificate | None) -> dict:
    if cert is None:
        return {
            "valid": False,
            "verification_code": code,
        }
    return {
        "valid": True,
        "verification_code": cert.verification_code,
        "achievement_label": cert.achievement_label,
        "issued_at": cert.issued_at.isoformat() if cert.issued_at else None,
        "holder_name": cert.user.full_name if cert.user_id else None,
        "holder_usn": cert.user.usn if cert.user_id else None,
        "team_name": cert.team.name if cert.team_id else None,
        "institution": cert.team.institution if cert.team_id else None,
        "event_id": str(cert.event_id),
        "event_title": cert.event.title if cert.event_id else None,
    }


def _serialize_notification(note: Notification, *, include_recipient: bool = False) -> dict:
    payload = {
        "id": str(note.pk),
        "user_id": str(note.user_id) if note.user_id else None,
        "event_id": str(note.event_id) if note.event_id else None,
        "event_title": note.event.title if note.event_id and note.event else None,
        "type": note.type,
        "title": note.title,
        "body": note.body,
        "related_id": str(note.related_id) if note.related_id else None,
        "is_read": bool(note.is_read),
        "created_at": note.created_at.isoformat() if note.created_at else None,
        "updated_at": note.updated_at.isoformat() if note.updated_at else None,
    }
    if include_recipient:
        payload["recipient"] = (
            {
                "id": str(note.user_id),
                "full_name": note.user.full_name,
                "email": note.user.email,
                "usn": note.user.usn,
                "role": note.user.role,
            }
            if note.user_id and note.user
            else None
        )
    return payload


class CertificateIssueSerializer(serializers.Serializer):
    event_id = serializers.UUIDField(required=False)
    team_id = serializers.UUIDField(required=False)

    def validate(self, attrs):
        if not attrs.get("event_id") and not attrs.get("team_id"):
            raise serializers.ValidationError(
                {"non_field_errors": ["Provide event_id or team_id to issue certificates."]}
            )
        return attrs


class NotificationReadSerializer(serializers.Serializer):
    is_read = serializers.BooleanField(default=True)


class AdminCertificateListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="List issued participation certificates (ADMIN only)", tags=["Certificates"])
    def get(self, request):
        queryset = Certificate.objects.select_related("user", "team", "event").order_by(
            "-issued_at", "-created_at"
        )
        event_id = (request.query_params.get("event_id") or "").strip()
        if event_id:
            queryset = queryset.filter(event_id=event_id)
        team_id = (request.query_params.get("team_id") or "").strip()
        if team_id:
            queryset = queryset.filter(team_id=team_id)
        search = (request.query_params.get("search") or "").strip()
        if search:
            queryset = queryset.filter(
                Q(verification_code__icontains=search)
                | Q(user__full_name__icontains=search)
                | Q(user__email__icontains=search)
                | Q(user__usn__icontains=search)
                | Q(team__name__icontains=search)
                | Q(event__title__icontains=search)
            )
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        return paginator.get_paginated_response(
            [_serialize_certificate(c) for c in page]
        )


class AdminCertificateIssueView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = CertificateIssueSerializer

    @extend_schema(
        summary="Issue missing participation certificates for completed event or eligible team (ADMIN only)",
        tags=["Certificates"],
        request=CertificateIssueSerializer,
    )
    def post(self, request):
        serializer = CertificateIssueSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        team_id = serializer.validated_data.get("team_id")
        event_id = serializer.validated_data.get("event_id")

        if team_id:
            team = get_object_or_404(
                Team.objects.select_related("event", "leader", "member_2"), pk=team_id
            )
            if not team.event.is_completed:
                raise Conflict(
                    "Certificates can only be issued after the event is marked completed."
                )
            if team.approval_status != Team.ApprovalStatus.APPROVED:
                raise Conflict("Only APPROVED teams can receive participation certificates.")
            from apps.payments.services import PaymentStateError, get_user_payment_state

            try:
                state = get_user_payment_state(team.leader, team=team)
            except PaymentStateError as exc:
                raise Conflict(str(exc)) from exc
            if not state["payment_verified"]:
                raise Conflict("Only teams with verified payment can receive participation certificates.")
            issued = maybe_issue_participation_certificates(team, actor=request.user)
            return Response(
                {
                    "issued_count": len(issued),
                    "certificates": [_serialize_certificate(c) for c in issued],
                },
                status=status.HTTP_201_CREATED if issued else status.HTTP_200_OK,
            )

        event = get_object_or_404(Event, pk=event_id)
        if not event.is_completed:
            raise Conflict(
                "Certificates can only be issued after the event is marked completed."
            )
        issued = issue_certificates_for_completed_event(event, actor=request.user)
        return Response(
            {
                "issued_count": len(issued),
                "certificates": [_serialize_certificate(c) for c in issued],
            },
            status=status.HTTP_201_CREATED if issued else status.HTTP_200_OK,
        )


class CertificateVerifyView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(summary="Verify a participation certificate by verification code", tags=["Certificates"])
    def get(self, request):
        code = (request.query_params.get("code") or "").strip()
        if not code:
            raise ValidationError({"code": "A verification code is required."})
        cert = (
            Certificate.objects.select_related("user", "team", "event")
            .filter(verification_code=code)
            .first()
        )
        return Response(_serialize_verification_payload(code, cert))


class AdminCertificateVerifyView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="Verify a certificate as SUPER_ADMIN", tags=["Certificates"])
    def get(self, request):
        code = (request.query_params.get("code") or "").strip()
        if not code:
            raise ValidationError({"code": "A verification code is required."})
        cert = (
            Certificate.objects.select_related("user", "team", "event")
            .filter(verification_code=code)
            .first()
        )
        return Response(_serialize_verification_payload(code, cert))


class MyCertificatesView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(summary="List current user's participation certificates", tags=["Certificates"])
    def get(self, request):
        if isinstance(request.user, Admin):
            return Response([])
        certs = (
            Certificate.objects.filter(user_id=request.user.pk)
            .select_related("user", "team", "event")
            .order_by("-issued_at")
        )
        return Response([_serialize_certificate(c) for c in certs])


class NotificationListView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(summary="List current user's notifications inbox", tags=["Notifications"])
    def get(self, request):
        if isinstance(request.user, Admin):
            return Response({"count": 0, "unread_count": 0, "next": None, "previous": None, "results": []})
        queryset = (
            Notification.objects.filter(user_id=request.user.pk)
            .select_related("event")
            .order_by("-created_at")
        )
        unread_count = queryset.filter(is_read=False).count()
        is_read_param = (request.query_params.get("is_read") or "").strip().lower()
        if is_read_param in {"true", "1"}:
            queryset = queryset.filter(is_read=True)
        elif is_read_param in {"false", "0"}:
            queryset = queryset.filter(is_read=False)
        type_filter = (request.query_params.get("type") or "").strip().upper()
        if type_filter in set(Notification.Type.values):
            queryset = queryset.filter(type=type_filter)
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        return Response(
            {
                "count": paginator.page.paginator.count,
                "unread_count": unread_count,
                "next": paginator.get_next_link(),
                "previous": paginator.get_previous_link(),
                "results": [_serialize_notification(n) for n in page],
            }
        )


class NotificationReadView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = NotificationReadSerializer

    @extend_schema(
        summary="Mark one notification read or unread (owner only)",
        tags=["Notifications"],
        request=NotificationReadSerializer,
    )
    def patch(self, request, pk):
        if isinstance(request.user, Admin):
            raise ValidationError({"detail": "Admin accounts do not own user notifications."})
        note = get_object_or_404(Notification.objects.select_related("event"), pk=pk, user_id=request.user.pk)
        serializer = NotificationReadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        next_read = serializer.validated_data["is_read"]
        if note.is_read != next_read:
            note.is_read = next_read
            note.save(update_fields=["is_read", "updated_at"])
        return Response(_serialize_notification(note))


class NotificationMarkAllReadView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(summary="Mark all current user notifications as read", tags=["Notifications"])
    def post(self, request):
        if isinstance(request.user, Admin):
            return Response({"updated_count": 0})
        updated = Notification.objects.filter(user_id=request.user.pk, is_read=False).update(is_read=True)
        return Response({"updated_count": updated})


class AdminNotificationListView(APIView):
    """Read-only SUPER_ADMIN visibility into platform notifications."""

    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(
        summary="List platform notifications (read-only, ADMIN only)",
        tags=["Notifications"],
        responses={200: OpenApiResponse(description="Paginated notification records")},
    )
    def get(self, request):
        queryset = Notification.objects.select_related("user", "event").order_by("-created_at")
        type_filter = (request.query_params.get("type") or "").strip().upper()
        if type_filter in set(Notification.Type.values):
            queryset = queryset.filter(type=type_filter)
        is_read_param = (request.query_params.get("is_read") or "").strip().lower()
        if is_read_param in {"true", "1"}:
            queryset = queryset.filter(is_read=True)
        elif is_read_param in {"false", "0"}:
            queryset = queryset.filter(is_read=False)
        event_id = (request.query_params.get("event_id") or "").strip()
        if event_id:
            queryset = queryset.filter(event_id=event_id)
        user_id = (request.query_params.get("user_id") or "").strip()
        if user_id:
            queryset = queryset.filter(user_id=user_id)
        search = (request.query_params.get("search") or "").strip()
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(body__icontains=search)
                | Q(user__full_name__icontains=search)
                | Q(user__email__icontains=search)
                | Q(user__usn__icontains=search)
            )
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        return paginator.get_paginated_response(
            [_serialize_notification(n, include_recipient=True) for n in page]
        )

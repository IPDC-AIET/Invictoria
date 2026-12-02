"""Announcement API views with canonical authors and audience filtering."""

from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import generics, serializers
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import Conflict
from apps.common.permissions import IsAdmin, IsAdminOrVolunteer, is_admin, is_volunteer
from apps.common.services import record_audit
from apps.users.admin_models import Admin

from .models import Announcement
from .serializers import AnnouncementSerializer


class AnnouncementExampleSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    title = serializers.CharField()
    body = serializers.CharField()
    status = serializers.CharField()
    published_at = serializers.DateTimeField(allow_null=True)
    audience = serializers.CharField()
    event_id = serializers.UUIDField(allow_null=True)


class AnnouncementPageSerializer(serializers.Serializer):
    count = serializers.IntegerField()
    next = serializers.CharField(allow_null=True)
    previous = serializers.CharField(allow_null=True)
    results = AnnouncementExampleSerializer(many=True)


def _published_feed(user):
    queryset = Announcement.objects.filter(status=Announcement.Status.PUBLISHED)
    if is_admin(user) or is_volunteer(user):
        return queryset
    from apps.teams.services import get_team_for_user

    team = get_team_for_user(user)
    query = Q(audience=Announcement.Audience.ALL)
    if team is not None:
        query |= Q(audience=Announcement.Audience.EVENT, event_id=team.event_id)
    return queryset.filter(query)


def _set_author(serializer, actor):
    if isinstance(actor, Admin) or getattr(actor, "role", None) == "SUPER_ADMIN":
        serializer.save(author_admin=actor, created_by=actor, author_user=None)
    else:
        serializer.save(author_user=actor, author_admin=None, created_by=None)


class AnnouncementListView(generics.ListAPIView):
    """Published announcements visible to the authenticated actor."""

    serializer_class = AnnouncementSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "options"]

    @extend_schema(
        summary="List published announcements",
        tags=["Announcements"],
        responses={200: OpenApiResponse(response=AnnouncementPageSerializer)},
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        return _published_feed(self.request.user).order_by("-published_at", "-created_at")


class AnnouncementAdminListCreateView(generics.ListCreateAPIView):
    """Admin-only list (drafts + published) and creation."""

    serializer_class = AnnouncementSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    http_method_names = ["get", "post", "options"]

    @extend_schema(
        summary="List all announcements (ADMIN only)",
        tags=["Announcements"],
        responses={200: OpenApiResponse(response=AnnouncementPageSerializer)},
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        summary="Create an announcement (ADMIN only)",
        tags=["Announcements"],
        request=AnnouncementSerializer,
        responses={201: AnnouncementSerializer},
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)

    def get_queryset(self):
        queryset = Announcement.objects.select_related("event").all().order_by("-created_at")

        status_filter = (self.request.query_params.get("status") or "").strip().upper()
        if status_filter:
            if status_filter not in set(Announcement.Status.values):
                raise ValidationError({"status": "Invalid status filter."})
            queryset = queryset.filter(status=status_filter)

        audience_filter = (self.request.query_params.get("audience") or "").strip().upper()
        if audience_filter:
            if audience_filter not in set(Announcement.Audience.values):
                raise ValidationError({"audience": "Invalid audience filter."})
            queryset = queryset.filter(audience=audience_filter)

        search = (self.request.query_params.get("search") or "").strip()
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(body__icontains=search)
                | Q(event__title__icontains=search)
            )

        return queryset

    def perform_create(self, serializer):
        _set_author(serializer, self.request.user)
        record_audit(
            self.request.user,
            "ANNOUNCEMENT_CREATED",
            changes={"title": serializer.validated_data.get("title", "")},
        )


class VolunteerAnnouncementCreateView(generics.CreateAPIView):
    """Volunteer authorship, which is separate from the admin table."""

    serializer_class = AnnouncementSerializer
    permission_classes = [IsAuthenticated, IsAdminOrVolunteer]
    http_method_names = ["post", "options"]

    @extend_schema(
        summary="Create an announcement (volunteer or admin)",
        tags=["Announcements"],
        request=AnnouncementSerializer,
        responses={201: AnnouncementSerializer},
    )
    def post(self, request, *args, **kwargs):
        if not (is_admin(request.user) or is_volunteer(request.user)):
            raise PermissionDenied("Volunteer or administrator access is required.")
        return super().post(request, *args, **kwargs)

    def perform_create(self, serializer):
        _set_author(serializer, self.request.user)
        record_audit(
            self.request.user,
            "ANNOUNCEMENT_CREATED",
            changes={"title": serializer.validated_data.get("title", "")},
        )


class AnnouncementUpdateView(APIView):
    """Admin-only PATCH and safe draft DELETE endpoint."""

    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = AnnouncementSerializer

    @extend_schema(
        summary="Partially update an announcement (ADMIN only)",
        tags=["Announcements"],
        request=AnnouncementSerializer,
        responses={200: AnnouncementSerializer},
    )
    def patch(self, request, pk):
        announcement = get_object_or_404(Announcement, pk=pk)
        serializer = AnnouncementSerializer(announcement, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        record_audit(
            request.user,
            "ANNOUNCEMENT_UPDATED",
            changes={"announcement_id": str(announcement.pk)},
        )
        return Response(AnnouncementSerializer(announcement).data)

    @extend_schema(
        summary="Safely delete a draft announcement (ADMIN only)",
        tags=["Announcements"],
        responses={204: OpenApiResponse(description="Draft announcement deleted")},
    )
    def delete(self, request, pk):
        announcement = get_object_or_404(Announcement, pk=pk)
        if announcement.status != Announcement.Status.DRAFT:
            raise Conflict(
                "Published announcements cannot be deleted. Unpublish to DRAFT first."
            )
        record_audit(
            request.user,
            "ANNOUNCEMENT_DELETED",
            changes={"announcement_id": str(announcement.pk), "title": announcement.title},
        )
        announcement.delete()
        return Response(status=204)

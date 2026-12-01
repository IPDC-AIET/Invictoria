"""Event and round endpoints backed by the canonical competition tables."""

from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.permissions import IsAdmin, is_admin
from apps.common.services import record_audit

from .models import Event, Round
from .permissions import IsEligibleTeamOrAdmin
from .serializers import (
    AdminRoundSerializer,
    EventSerializer,
    RoundPublicSerializer,
    RoundWriteSerializer,
)


def current_event():
    now = timezone.now()
    event = (
        Event.objects.filter(is_completed=False)
        .filter(models_current_now(now))
        .order_by("starts_at", "created_at")
        .first()
    )
    if event:
        return event
    return (
        Event.objects.filter(is_completed=False, registration_closes_at__gt=now)
        .order_by("registration_closes_at")
        .first()
    )


def models_current_now(now):
    """Q object matching events that are live now or still to start soon."""
    from django.db.models import Q

    return Q(ends_at__isnull=True) | Q(ends_at__gte=now)


class EventListView(APIView):
    """Publicly readable active event catalog for authenticated users."""

    permission_classes = [IsAuthenticated]
    serializer_class = EventSerializer

    @extend_schema(
        summary="List active competition events",
        tags=["Competition"],
        responses={
            200: EventSerializer(many=True),
            401: OpenApiResponse(description="Unauthorized"),
        },
    )
    def get(self, request):
        events = Event.objects.filter(is_completed=False).order_by("starts_at", "created_at")
        return Response(EventSerializer(events, many=True).data)


class CurrentCompetitionView(APIView):
    permission_classes = [IsAuthenticated, IsEligibleTeamOrAdmin]
    serializer_class = EventSerializer

    @extend_schema(
        summary="Get current competition",
        tags=["Competition"],
        responses={
            200: EventSerializer,
            401: OpenApiResponse(description="Unauthorized"),
            403: OpenApiResponse(description="Forbidden"),
            404: OpenApiResponse(description="No current event"),
        },
    )
    def get(self, request):
        event = current_event()
        if event is None:
            raise NotFound("No current competition configured yet.")
        payload = EventSerializer(event).data
        rounds = Round.objects.filter(event=event)
        if not is_admin(request.user):
            rounds = rounds.filter(status=Round.Status.PUBLISHED)
        payload["rounds"] = (
            AdminRoundSerializer(rounds, many=True).data
            if is_admin(request.user)
            else RoundPublicSerializer(rounds, many=True).data
        )
        return Response(payload)


class RoundListView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = RoundPublicSerializer

    @extend_schema(
        summary="List rounds",
        tags=["Competition"],
        parameters=[
            OpenApiParameter(
                name="event_id",
                location=OpenApiParameter.QUERY,
                required=False,
                type=OpenApiTypes.UUID,
            )
        ],
        responses={
            200: RoundPublicSerializer(many=True),
            401: OpenApiResponse(description="Unauthorized"),
        },
    )
    def get(self, request):
        event_id = request.query_params.get("event_id")
        rounds = Round.objects.all()
        if event_id:
            rounds = rounds.filter(event_id=event_id)
        else:
            event = current_event()
            if event is not None:
                rounds = rounds.filter(event=event)
        if not is_admin(request.user):
            rounds = rounds.filter(status=Round.Status.PUBLISHED)
        return Response(RoundPublicSerializer(rounds, many=True).data)


class AdminRoundCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = RoundWriteSerializer

    @extend_schema(
        summary="Create round",
        tags=["Competition"],
        request=RoundWriteSerializer,
        responses={201: AdminRoundSerializer, 400: OpenApiResponse(description="Validation error")},
    )
    def post(self, request):
        if not is_admin(request.user):
            raise PermissionDenied("Administrator access is required.")
        data = request.data.copy()
        if "event_id" not in data:
            event = current_event()
            if event is None:
                raise ValidationError({"event_id": "An explicit event_id is required."})
            data["event_id"] = str(event.pk)
        serializer = RoundWriteSerializer(data=data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        round_obj = serializer.save()
        record_audit(
            request.user,
            "ROUND_CREATED",
            changes={"round_id": str(round_obj.pk), "event_id": str(round_obj.event_id)},
        )
        return Response(AdminRoundSerializer(round_obj).data, status=status.HTTP_201_CREATED)


class AdminRoundUpdateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = RoundWriteSerializer

    @extend_schema(
        summary="Update round",
        tags=["Competition"],
        request=RoundWriteSerializer,
        responses={200: AdminRoundSerializer, 400: OpenApiResponse(description="Validation error")},
    )
    def patch(self, request, pk):
        if not is_admin(request.user):
            raise PermissionDenied("Administrator access is required.")
        round_obj = get_object_or_404(Round, pk=pk)
        serializer = RoundWriteSerializer(
            round_obj, data=request.data, partial=True, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        round_obj = serializer.save()
        record_audit(
            request.user,
            "ROUND_UPDATED",
            changes={"round_id": str(round_obj.pk), "fields": sorted(request.data)},
        )
        return Response(AdminRoundSerializer(round_obj).data)

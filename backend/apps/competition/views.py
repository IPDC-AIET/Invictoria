"""Event and round endpoints backed by the canonical competition tables."""

from django.db import transaction
from django.db.models import Q, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import Conflict
from apps.common.permissions import IsAdmin, is_admin
from apps.common.services import record_audit

from .models import Event, Match, Round, RoundCriteria, Topic
from .permissions import IsEligibleTeamOrAdmin
from .serializers import (
    AdminMatchSerializer,
    AdminRoundSerializer,
    EventSerializer,
    EventWriteSerializer,
    MatchWriteSerializer,
    RoundCriterionSerializer,
    RoundCriterionWriteSerializer,
    RoundPublicSerializer,
    RoundWriteSerializer,
    TopicSerializer,
    TopicWriteSerializer,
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
    permission_classes = [AllowAny]
    serializer_class = RoundPublicSerializer

    @extend_schema(
        summary="List rounds",
        description="Published rounds are public; drafts are only returned to admins.",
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

    @extend_schema(summary="List all rounds including drafts (ADMIN only)", tags=["Competition"])
    def get(self, request):
        rounds = Round.objects.select_related("event").prefetch_related("criteria").all()
        event_id = request.query_params.get("event_id")
        if event_id:
            rounds = rounds.filter(event_id=event_id)
        return Response({"results": AdminRoundSerializer(rounds, many=True).data})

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
        summary="Get round details (ADMIN only)",
        tags=["Competition"],
        responses={200: AdminRoundSerializer},
    )
    def get(self, request, pk):
        round_obj = get_object_or_404(
            Round.objects.select_related("event", "topic").prefetch_related("criteria"),
            pk=pk,
        )
        return Response(AdminRoundSerializer(round_obj).data)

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

    @extend_schema(
        summary="Safely delete an un-scored draft round (ADMIN only)",
        tags=["Competition"],
        responses={204: OpenApiResponse(description="Round deleted")},
    )
    def delete(self, request, pk):
        from apps.scores.models import Score

        with transaction.atomic():
            round_obj = get_object_or_404(Round.objects.select_for_update(), pk=pk)
            if round_obj.status == Round.Status.PUBLISHED:
                raise Conflict("Published rounds cannot be deleted. Unpublish to DRAFT first.")
            if Score.objects.filter(round=round_obj).exists():
                raise Conflict("Cannot delete a round with recorded scores.")
            if Match.objects.filter(round=round_obj).exists():
                raise Conflict("Cannot delete a round with scheduled matches. Delete those matches first.")
            RoundCriteria.objects.filter(round=round_obj).delete()
            record_audit(
                request.user,
                "ROUND_DELETED",
                changes={
                    "round_id": str(round_obj.pk),
                    "event_id": str(round_obj.event_id),
                    "name": round_obj.name,
                },
            )
            round_obj.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


def _serialize_admin_event(event):
    from apps.scores.models import Score
    from apps.teams.models import Team

    teams = list(Team.objects.filter(event=event))
    rounds = list(
        Round.objects.filter(event=event)
        .select_related("topic")
        .prefetch_related("criteria")
        .order_by("sequence")
    )
    scores_count = Score.objects.filter(round__event=event).count()
    participants_count = sum(t.team_size for t in teams)

    return {
        **EventSerializer(event).data,
        "identifier": str(event.pk).split("-")[0].upper(),
        "teams_count": len(teams),
        "approved_teams_count": sum(
            1 for t in teams if t.approval_status == Team.ApprovalStatus.APPROVED
        ),
        "pending_teams_count": sum(
            1 for t in teams if t.approval_status == Team.ApprovalStatus.PENDING
        ),
        "participants_count": participants_count,
        "rounds_count": len(rounds),
        "published_rounds_count": sum(
            1 for r in rounds if r.status == Round.Status.PUBLISHED
        ),
        "open_scoring_rounds_count": sum(1 for r in rounds if r.is_scoring_open),
        "scores_count": scores_count,
        "rounds": AdminRoundSerializer(rounds, many=True).data,
        "created_at": event.created_at.isoformat() if event.created_at else None,
        "updated_at": event.updated_at.isoformat() if event.updated_at else None,
    }


def _ensure_default_payment_configs(event):
    from apps.payments.models import PaymentConfig

    defaults = [
        (PaymentConfig.PaymentType.SOLO, 5000),
        (PaymentConfig.PaymentType.PAIR_TOTAL, 10000),
        (PaymentConfig.PaymentType.JOINER, 5000),
    ]
    for ptype, amount in defaults:
        PaymentConfig.objects.get_or_create(
            event=event,
            payment_type=ptype,
            defaults={"amount_paise": amount, "currency": event.currency},
        )


class AdminEventListCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="List all events with stats and rounds (ADMIN only)", tags=["Competition"])
    def get(self, request):
        events = Event.objects.all().order_by("is_completed", "-starts_at", "-created_at")
        status_filter = (request.query_params.get("status") or "").strip().lower()
        if status_filter == "active":
            events = events.filter(is_completed=False)
        elif status_filter == "completed":
            events = events.filter(is_completed=True)

        search = (request.query_params.get("search") or "").strip()
        if search:
            events = events.filter(
                Q(title__icontains=search)
                | Q(venue__icontains=search)
                | Q(description__icontains=search)
            )

        return Response({"results": [_serialize_admin_event(e) for e in events]})

    @extend_schema(
        summary="Create an event (ADMIN only)",
        tags=["Competition"],
        request=EventWriteSerializer,
    )
    def post(self, request):
        serializer = EventWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            event = serializer.save()
            _ensure_default_payment_configs(event)
            record_audit(
                request.user,
                "EVENT_CREATED",
                changes={"event_id": str(event.pk), "title": event.title},
            )
        return Response(_serialize_admin_event(event), status=status.HTTP_201_CREATED)


class AdminEventDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="Get event details (ADMIN only)", tags=["Competition"])
    def get(self, request, pk):
        from apps.scores.models import Score
        from apps.teams.admin_services import serialize_admin_team
        from apps.teams.models import Team
        from apps.teams.volunteer_services import (
            _payment_maps,
            _score_maps,
            _serialize_activity_for_teams,
            serialize_score_item,
        )

        event = get_object_or_404(Event, pk=pk)
        payload = _serialize_admin_event(event)

        teams = list(
            Team.objects.filter(event=event)
            .select_related("event", "leader", "member_2", "assigned_volunteer")
            .order_by("name")
        )
        member_pay_map, team_pay_map = _payment_maps(teams)
        score_totals, score_counts = _score_maps(teams)
        payload["teams"] = [
            serialize_admin_team(
                t, member_pay_map, team_pay_map, score_totals, score_counts
            )
            for t in teams
        ]

        scores = (
            Score.objects.filter(round__event=event)
            .select_related(
                "team",
                "round",
                "criterion",
                "updated_by_user",
                "updated_by_admin",
                "awarded_by",
            )
            .order_by("round__sequence", "team__name", "criterion__sort_order")[:50]
        )
        payload["scores"] = [serialize_score_item(s) for s in scores]
        payload["recent_activity"] = _serialize_activity_for_teams(
            [t.pk for t in teams], limit=15
        )
        return Response(payload)

    @extend_schema(
        summary="Update event details or completion status (ADMIN only)",
        tags=["Competition"],
        request=EventWriteSerializer,
    )
    def patch(self, request, pk):
        with transaction.atomic():
            event = get_object_or_404(Event.objects.select_for_update(), pk=pk)
            was_completed = event.is_completed
            serializer = EventWriteSerializer(event, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            event = serializer.save()
            record_audit(
                request.user,
                "EVENT_UPDATED",
                changes={
                    "event_id": str(event.pk),
                    "title": event.title,
                    "is_completed": event.is_completed,
                    "fields": sorted(request.data),
                },
            )
            if not was_completed and event.is_completed:
                from apps.common.certificates import issue_certificates_for_completed_event

                issue_certificates_for_completed_event(event, actor=request.user)
        return Response(_serialize_admin_event(event))

    @extend_schema(
        summary="Safely delete an unused draft event (ADMIN only)",
        tags=["Competition"],
        responses={204: OpenApiResponse(description="Event deleted")},
    )
    def delete(self, request, pk):
        from apps.announcements.models import Announcement
        from apps.common.models import Certificate, Notification
        from apps.payments.models import MemberPayment, PaymentConfig
        from apps.scores.models import Score
        from apps.teams.models import Team

        with transaction.atomic():
            event = get_object_or_404(Event.objects.select_for_update(), pk=pk)
            if event.is_completed:
                raise Conflict("Completed events cannot be deleted.")
            if Team.objects.filter(event=event).exists():
                raise Conflict("Cannot delete an event that has registered teams.")
            if MemberPayment.objects.filter(event=event).exists():
                raise Conflict("Cannot delete an event with payment records.")
            if Score.objects.filter(round__event=event).exists():
                raise Conflict("Cannot delete an event with recorded scores.")
            if Certificate.objects.filter(event=event).exists():
                raise Conflict("Cannot delete an event with issued certificates.")
            if Round.objects.filter(event=event, status=Round.Status.PUBLISHED).exists():
                raise Conflict("Unpublish all rounds before deleting this event.")
            if Match.objects.filter(round__event=event).exists():
                raise Conflict("Delete scheduled matches before deleting this event.")
            if Announcement.objects.filter(event=event).exists():
                raise Conflict("Cannot delete an event that has associated announcements.")

            RoundCriteria.objects.filter(round__event=event).delete()
            Round.objects.filter(event=event).delete()
            Topic.objects.filter(event=event).delete()
            PaymentConfig.objects.filter(event=event).delete()
            Notification.objects.filter(event=event).delete()
            record_audit(
                request.user,
                "EVENT_DELETED",
                changes={"event_id": str(event.pk), "title": event.title},
            )
            event.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminRoundListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="List all rounds including drafts (ADMIN only)", tags=["Competition"])
    def get(self, request):
        rounds = Round.objects.select_related("event", "topic").prefetch_related("criteria").all()
        event_id = request.query_params.get("event_id")
        if event_id:
            rounds = rounds.filter(event_id=event_id)
        return Response({"results": AdminRoundSerializer(rounds, many=True).data})


class AdminRoundCriterionCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(
        summary="Add scoring criterion to a round (ADMIN only)",
        tags=["Competition"],
        request=RoundCriterionWriteSerializer,
    )
    def post(self, request, round_id):
        round_obj = get_object_or_404(Round, pk=round_id)
        serializer = RoundCriterionWriteSerializer(
            data=request.data, context={"round": round_obj}
        )
        serializer.is_valid(raise_exception=True)
        criterion = serializer.save(round=round_obj)
        record_audit(
            request.user,
            "ROUND_CRITERION_CREATED",
            changes={"round_id": str(round_obj.pk), "criterion": criterion.criterion_key},
        )
        return Response(RoundCriterionSerializer(criterion).data, status=status.HTTP_201_CREATED)


class AdminRoundCriterionUpdateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(
        summary="Update a round criterion (ADMIN only)",
        tags=["Competition"],
        request=RoundCriterionWriteSerializer,
    )
    def patch(self, request, pk):
        criterion = get_object_or_404(RoundCriteria, pk=pk)
        serializer = RoundCriterionWriteSerializer(
            criterion, data=request.data, partial=True, context={"round": criterion.round}
        )
        serializer.is_valid(raise_exception=True)
        criterion = serializer.save()
        record_audit(
            request.user,
            "ROUND_CRITERION_UPDATED",
            changes={"criterion_id": str(criterion.pk), "fields": sorted(request.data)},
        )
        return Response(RoundCriterionSerializer(criterion).data)

    @extend_schema(
        summary="Safely delete an un-scored round criterion (ADMIN only)",
        tags=["Competition"],
        responses={204: OpenApiResponse(description="Criterion deleted")},
    )
    def delete(self, request, pk):
        from apps.scores.models import Score

        with transaction.atomic():
            criterion = get_object_or_404(RoundCriteria.objects.select_for_update(), pk=pk)
            if Score.objects.filter(criterion=criterion).exists():
                raise Conflict(
                    "Criterion has recorded scores and cannot be deleted; deactivate it instead."
                )
            record_audit(
                request.user,
                "ROUND_CRITERION_DELETED",
                changes={
                    "criterion_id": str(criterion.pk),
                    "round_id": str(criterion.round_id),
                    "criterion_key": criterion.criterion_key,
                },
            )
            criterion.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class TopicListView(APIView):
    """Published debate topics for authenticated participants & volunteers."""

    permission_classes = [IsAuthenticated]

    @extend_schema(summary="List published debate topics", tags=["Competition"])
    def get(self, request):
        queryset = Topic.objects.select_related("event", "created_by").order_by("title")
        if not is_admin(request.user):
            queryset = queryset.filter(status=Topic.Status.PUBLISHED)
        event_id = request.query_params.get("event_id")
        if event_id:
            queryset = queryset.filter(Q(event_id=event_id) | Q(event__isnull=True))
        return Response(TopicSerializer(queryset, many=True).data)


class AdminTopicListCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="List all debate topics (ADMIN only)", tags=["Competition"])
    def get(self, request):
        queryset = Topic.objects.select_related("event", "created_by").order_by("-created_at", "title")
        status_filter = (request.query_params.get("status") or "").strip().upper()
        if status_filter in {Topic.Status.DRAFT, Topic.Status.PUBLISHED}:
            queryset = queryset.filter(status=status_filter)
        event_id = (request.query_params.get("event_id") or "").strip()
        if event_id == "global":
            queryset = queryset.filter(event__isnull=True)
        elif event_id:
            queryset = queryset.filter(event_id=event_id)
        search = (request.query_params.get("search") or "").strip()
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search) | Q(description__icontains=search)
            )
        return Response({"results": TopicSerializer(queryset, many=True).data})

    @extend_schema(
        summary="Create a debate topic (ADMIN only)",
        tags=["Competition"],
        request=TopicWriteSerializer,
    )
    def post(self, request):
        serializer = TopicWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        topic = serializer.save(created_by=request.user)
        record_audit(
            request.user,
            "TOPIC_CREATED",
            changes={
                "topic_id": str(topic.pk),
                "title": topic.title,
                "status": topic.status,
                "event_id": str(topic.event_id) if topic.event_id else None,
            },
        )
        return Response(TopicSerializer(topic).data, status=status.HTTP_201_CREATED)


class AdminTopicDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="Get debate topic detail (ADMIN only)", tags=["Competition"])
    def get(self, request, pk):
        topic = get_object_or_404(Topic.objects.select_related("event", "created_by"), pk=pk)
        return Response(TopicSerializer(topic).data)

    @extend_schema(
        summary="Update or publish a debate topic (ADMIN only)",
        tags=["Competition"],
        request=TopicWriteSerializer,
    )
    def patch(self, request, pk):
        topic = get_object_or_404(Topic, pk=pk)
        serializer = TopicWriteSerializer(topic, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        topic = serializer.save()
        record_audit(
            request.user,
            "TOPIC_UPDATED",
            changes={
                "topic_id": str(topic.pk),
                "title": topic.title,
                "status": topic.status,
                "fields": sorted(request.data),
            },
        )
        return Response(TopicSerializer(topic).data)

    @extend_schema(
        summary="Safely delete an unlinked debate topic (ADMIN only)",
        tags=["Competition"],
        responses={204: OpenApiResponse(description="Topic deleted")},
    )
    def delete(self, request, pk):
        with transaction.atomic():
            topic = get_object_or_404(Topic.objects.select_for_update(), pk=pk)
            if Round.objects.filter(topic=topic).exists():
                raise Conflict(
                    "Cannot delete a topic assigned to rounds. Unlink it from rounds first."
                )
            record_audit(
                request.user,
                "TOPIC_DELETED",
                changes={"topic_id": str(topic.pk), "title": topic.title},
            )
            topic.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminMatchListCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="List matches across rounds/events (ADMIN only)", tags=["Competition"])
    def get(self, request):
        queryset = (
            Match.objects.select_related(
                "round", "round__event", "team_a", "team_b", "winner_team"
            )
            .order_by("round__sequence", "scheduled_at", "created_at")
        )
        event_id = (request.query_params.get("event_id") or "").strip()
        if event_id:
            queryset = queryset.filter(round__event_id=event_id)
        round_id = (request.query_params.get("round_id") or "").strip()
        if round_id:
            queryset = queryset.filter(round_id=round_id)
        status_filter = (request.query_params.get("status") or "").strip().upper()
        if status_filter in set(Match.Status.values):
            queryset = queryset.filter(status=status_filter)
        search = (request.query_params.get("search") or "").strip()
        if search:
            queryset = queryset.filter(
                Q(round__name__icontains=search)
                | Q(team_a__name__icontains=search)
                | Q(team_b__name__icontains=search)
                | Q(winner_team__name__icontains=search)
            )
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        return paginator.get_paginated_response(AdminMatchSerializer(page, many=True).data)

    @extend_schema(
        summary="Schedule/create a match (ADMIN only)",
        tags=["Competition"],
        request=MatchWriteSerializer,
    )
    def post(self, request):
        serializer = MatchWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        match = serializer.save()
        match = Match.objects.select_related(
            "round", "round__event", "team_a", "team_b", "winner_team"
        ).get(pk=match.pk)
        record_audit(
            request.user,
            "MATCH_CREATED",
            target_team=match.team_a,
            changes={
                "match_id": str(match.pk),
                "round_id": str(match.round_id),
                "status": match.status,
                "team_a_id": str(match.team_a_id) if match.team_a_id else None,
                "team_b_id": str(match.team_b_id) if match.team_b_id else None,
            },
        )
        return Response(AdminMatchSerializer(match).data, status=status.HTTP_201_CREATED)


class AdminMatchDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="Get match detail (ADMIN only)", tags=["Competition"])
    def get(self, request, pk):
        match = get_object_or_404(
            Match.objects.select_related(
                "round", "round__event", "team_a", "team_b", "winner_team"
            ),
            pk=pk,
        )
        return Response(AdminMatchSerializer(match).data)

    @extend_schema(
        summary="Update match teams, schedule, status, or winner (ADMIN only)",
        tags=["Competition"],
        request=MatchWriteSerializer,
    )
    def patch(self, request, pk):
        match = get_object_or_404(Match, pk=pk)
        serializer = MatchWriteSerializer(match, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        match = serializer.save()
        match = Match.objects.select_related(
            "round", "round__event", "team_a", "team_b", "winner_team"
        ).get(pk=match.pk)
        record_audit(
            request.user,
            "MATCH_UPDATED",
            target_team=match.winner_team or match.team_a,
            changes={
                "match_id": str(match.pk),
                "round_id": str(match.round_id),
                "status": match.status,
                "winner_team_id": str(match.winner_team_id) if match.winner_team_id else None,
                "fields": sorted(request.data),
            },
        )
        return Response(AdminMatchSerializer(match).data)

    @extend_schema(
        summary="Safely delete an un-scored match (ADMIN only)",
        tags=["Competition"],
        responses={204: OpenApiResponse(description="Match deleted")},
    )
    def delete(self, request, pk):
        from apps.scores.models import Score

        with transaction.atomic():
            match = get_object_or_404(Match.objects.select_for_update(), pk=pk)
            if Score.objects.filter(match=match).exists():
                raise Conflict("Cannot delete a match that has recorded scores.")
            record_audit(
                request.user,
                "MATCH_DELETED",
                changes={"match_id": str(match.pk), "round_id": str(match.round_id)},
            )
            match.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

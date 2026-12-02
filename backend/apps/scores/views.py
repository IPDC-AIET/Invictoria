"""Score entry, exact-score reads, and the privacy-safe public leaderboard."""

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.permissions import IsAdmin, IsVolunteer
from apps.teams.volunteer_services import (
    _serialize_rounds_for_events,
    get_assigned_team_or_403,
    list_volunteer_teams,
    serialize_score_item,
)

from .models import Score
from .ranking import exact_scores, public_leaderboard
from .serializers import (
    ExactScoreSerializer,
    LeaderboardSerializer,
    ScoreReadSerializer,
    ScoreWriteSerializer,
)
from .services import create_score, update_score


class AdminScoreCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = ScoreWriteSerializer

    @extend_schema(
        summary="Enter a score",
        tags=["Scores"],
        request=ScoreWriteSerializer,
        responses={201: ScoreReadSerializer, 409: OpenApiResponse(description="Conflict")},
    )
    def post(self, request):
        serializer = ScoreWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        score = create_score(serializer.validated_data, request.user)
        return Response(ScoreReadSerializer(score).data, status=201)


class AdminScoreUpdateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = ScoreWriteSerializer

    def _update(self, request, pk, partial):
        score = get_object_or_404(Score, pk=pk)
        serializer = ScoreWriteSerializer(
            score, data=request.data, partial=partial
        )
        serializer.is_valid(raise_exception=True)
        score = update_score(score, serializer.validated_data, request.user)
        return Response(ScoreReadSerializer(score).data)

    @extend_schema(
        summary="Replace a score",
        tags=["Scores"],
        request=ScoreWriteSerializer,
        responses={200: ScoreReadSerializer},
    )
    def put(self, request, pk):
        return self._update(request, pk, partial=False)

    @extend_schema(
        summary="Update a score",
        tags=["Scores"],
        request=ScoreWriteSerializer,
        responses={200: ScoreReadSerializer},
    )
    def patch(self, request, pk):
        return self._update(request, pk, partial=True)


class LeaderboardView(APIView):
    """Public rank-only feed; no exact scores leave the backend."""

    permission_classes = [AllowAny]
    serializer_class = LeaderboardSerializer

    @extend_schema(
        summary="Public leaderboard",
        description="Rank, team and status only. Safe for 2-second polling.",
        tags=["Scores"],
        responses={200: LeaderboardSerializer(many=True)},
    )
    def get(self, request):
        rows = public_leaderboard(
            event_id=request.query_params.get("event_id"),
            round_id=request.query_params.get("round_id"),
        )
        return Response(LeaderboardSerializer(rows, many=True).data)


class ExactScoreView(APIView):
    """Exact scores with mandatory backend-side actor filtering."""

    permission_classes = [IsAuthenticated]
    serializer_class = ExactScoreSerializer

    @extend_schema(
        summary="Get exact scores visible to the caller",
        tags=["Scores"],
        responses={200: ExactScoreSerializer(many=True)},
    )
    def get(self, request):
        rows = exact_scores(
            request.user,
            team_id=request.query_params.get("team_id"),
            round_id=request.query_params.get("round_id"),
        )
        return Response(ExactScoreSerializer(rows, many=True).data)


class VolunteerScoreListCreateView(APIView):
    """List or create scores strictly for teams assigned to the volunteer."""

    permission_classes = [IsAuthenticated, IsVolunteer]
    serializer_class = ScoreWriteSerializer

    @extend_schema(
        summary="List scores and scoring metadata for assigned teams",
        tags=["Scores"],
        responses={200: OpenApiResponse(description="Volunteer-scoped scores")},
    )
    def get(self, request):
        team_id = request.query_params.get("team_id")
        round_id = request.query_params.get("round_id")

        if team_id:
            get_assigned_team_or_403(team_id, request.user)

        queryset = (
            Score.objects.filter(team__assigned_volunteer=request.user)
            .select_related(
                "team",
                "round",
                "criterion",
                "updated_by_user",
                "updated_by_admin",
                "awarded_by",
            )
            .order_by("round__sequence", "team__name", "criterion__sort_order")
        )
        if team_id:
            queryset = queryset.filter(team_id=team_id)
        if round_id:
            queryset = queryset.filter(round_id=round_id)

        teams = list_volunteer_teams(request.user)
        event_ids = list({t["event_id"] for t in teams})
        rounds = _serialize_rounds_for_events(event_ids)
        return Response(
            {
                "results": [serialize_score_item(s) for s in queryset],
                "teams": teams,
                "rounds": rounds,
            }
        )

    @extend_schema(
        summary="Enter a score for an assigned team",
        tags=["Scores"],
        request=ScoreWriteSerializer,
        responses={201: OpenApiResponse(description="Score created")},
    )
    def post(self, request):
        serializer = ScoreWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        get_assigned_team_or_403(serializer.validated_data["team_id"], request.user)
        score = create_score(serializer.validated_data, request.user)
        score = Score.objects.select_related(
            "team",
            "round",
            "criterion",
            "updated_by_user",
            "updated_by_admin",
            "awarded_by",
        ).get(pk=score.pk)
        return Response(serialize_score_item(score), status=201)


class VolunteerScoreUpdateView(APIView):
    """Update a score strictly for a team assigned to the volunteer."""

    permission_classes = [IsAuthenticated, IsVolunteer]
    serializer_class = ScoreWriteSerializer

    def _update(self, request, pk, partial):
        score = get_object_or_404(
            Score.objects.select_related(
                "team",
                "round",
                "criterion",
                "updated_by_user",
                "updated_by_admin",
                "awarded_by",
            ),
            pk=pk,
        )
        get_assigned_team_or_403(score.team_id, request.user)
        serializer = ScoreWriteSerializer(score, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        score = update_score(score, serializer.validated_data, request.user)
        score.refresh_from_db()
        return Response(serialize_score_item(score))

    @extend_schema(
        summary="Replace a score for an assigned team",
        tags=["Scores"],
        request=ScoreWriteSerializer,
        responses={200: OpenApiResponse(description="Score updated")},
    )
    def put(self, request, pk):
        return self._update(request, pk, partial=False)

    @extend_schema(
        summary="Update a score for an assigned team",
        tags=["Scores"],
        request=ScoreWriteSerializer,
        responses={200: OpenApiResponse(description="Score updated")},
    )
    def patch(self, request, pk):
        return self._update(request, pk, partial=True)

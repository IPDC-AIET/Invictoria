"""Score entry, exact-score reads, and the privacy-safe public leaderboard."""

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.permissions import IsAdmin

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

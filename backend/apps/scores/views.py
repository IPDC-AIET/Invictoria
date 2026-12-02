"""Score entry, exact-score reads, and the privacy-safe public leaderboard."""

from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.admin_dashboard import ACTION_LABELS, _actor_name, _activity_detail, _relative_time
from apps.common.models import AuditLog
from apps.common.permissions import IsAdmin, IsVolunteer
from apps.competition.models import Event, Match, Round, RoundCriteria
from apps.teams.admin_services import serialize_admin_team
from apps.teams.models import Team
from apps.teams.volunteer_services import (
    _payment_maps,
    _score_maps,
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
from .services import create_score, delete_score, update_score


class AdminScoreCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = ScoreWriteSerializer

    @extend_schema(
        summary="List all scores across teams with scoring metadata & history (ADMIN only)",
        tags=["Scores"],
        responses={200: OpenApiResponse(description="Admin global scores")},
    )
    def get(self, request):
        event_id = request.query_params.get("event_id")
        round_id = request.query_params.get("round_id")
        team_id = request.query_params.get("team_id")
        participant_id = request.query_params.get("participant_id")
        search = (request.query_params.get("search") or "").strip()

        queryset = (
            Score.objects.select_related(
                "team",
                "team__event",
                "round",
                "criterion",
                "updated_by_user",
                "updated_by_admin",
                "awarded_by",
            )
            .order_by("round__sequence", "team__name", "criterion__sort_order")
        )
        if event_id:
            queryset = queryset.filter(team__event_id=event_id)
        if round_id:
            queryset = queryset.filter(round_id=round_id)
        if team_id:
            queryset = queryset.filter(team_id=team_id)
        if participant_id:
            queryset = queryset.filter(
                Q(team__leader_id=participant_id) | Q(team__member_2_id=participant_id)
            )
        if search:
            queryset = queryset.filter(
                Q(team__name__icontains=search)
                | Q(round__name__icontains=search)
                | Q(criterion__label__icontains=search)
                | Q(team__leader__full_name__icontains=search)
                | Q(team__leader__usn__icontains=search)
                | Q(team__member_2__full_name__icontains=search)
                | Q(team__member_2__usn__icontains=search)
            )

        results = []
        for s in queryset:
            item = serialize_score_item(s)
            item["event_title"] = s.team.event.title if s.team and s.team.event else None
            item["round_sequence"] = s.round.sequence if s.round else None
            item["weight"] = float(s.criterion.weight) if s.criterion else 1.0
            results.append(item)

        teams_qs = Team.objects.select_related(
            "event", "leader", "member_2", "assigned_volunteer"
        ).order_by("name")
        if event_id:
            teams_qs = teams_qs.filter(event_id=event_id)
        teams_list = list(teams_qs)
        member_pay_map, team_pay_map = _payment_maps(teams_list)
        score_totals, score_counts = _score_maps(teams_list)
        serialized_teams = [
            serialize_admin_team(
                t, member_pay_map, team_pay_map, score_totals, score_counts
            )
            for t in teams_list
        ]

        events_list = [
            {
                "id": str(e.pk),
                "title": e.title,
                "is_completed": e.is_completed,
            }
            for e in Event.objects.all().order_by("is_completed", "-starts_at")
        ]

        rounds_qs = Round.objects.select_related("event").order_by("event_id", "sequence")
        if event_id:
            rounds_qs = rounds_qs.filter(event_id=event_id)
        rounds_list = list(rounds_qs)
        criteria_by_round = {}
        for c in RoundCriteria.objects.filter(round__in=rounds_list, is_active=True).order_by(
            "sort_order", "label"
        ):
            criteria_by_round.setdefault(c.round_id, []).append(
                {
                    "id": str(c.pk),
                    "criterion_key": c.criterion_key,
                    "label": c.label,
                    "max_score": float(c.max_score),
                    "weight": float(c.weight),
                    "sort_order": c.sort_order,
                }
            )
        now = timezone.now()
        serialized_rounds = []
        for r in rounds_list:
            within_window = (not r.starts_at or now >= r.starts_at) and (
                not r.ends_at or now <= r.ends_at
            )
            serialized_rounds.append(
                {
                    "id": str(r.pk),
                    "event_id": str(r.event_id),
                    "event_title": r.event.title if r.event else None,
                    "name": r.name,
                    "sequence": r.sequence,
                    "description": r.description,
                    "status": r.status,
                    "is_scoring_open": bool(r.is_scoring_open),
                    "can_score_now": bool(
                        r.status == Round.Status.PUBLISHED
                        and r.is_scoring_open
                        and within_window
                        and not (r.event and r.event.is_completed)
                    ),
                    "starts_at": r.starts_at.isoformat() if r.starts_at else None,
                    "ends_at": r.ends_at.isoformat() if r.ends_at else None,
                    "criteria": criteria_by_round.get(r.pk, []),
                }
            )

        history_logs = AuditLog.objects.filter(
            action__in=["SCORE_CREATED", "SCORE_UPDATED"]
        ).order_by("-created_at")[:25]
        history = [
            {
                "id": str(log.pk),
                "action": log.action,
                "title": ACTION_LABELS.get(log.action, (log.action, "info"))[0],
                "detail": _activity_detail(log),
                "time": _relative_time(log.created_at),
                "created_at": log.created_at.isoformat() if log.created_at else None,
                "actor": _actor_name(log),
                "team_id": str(log.target_team_id) if log.target_team_id else None,
                "changes": log.changes_json or {},
            }
            for log in history_logs
        ]

        matches_qs = Match.objects.select_related("round", "team_a", "team_b").order_by(
            "round__sequence", "scheduled_at", "created_at"
        )
        if event_id:
            matches_qs = matches_qs.filter(round__event_id=event_id)
        if round_id:
            matches_qs = matches_qs.filter(round_id=round_id)
        serialized_matches = [
            {
                "id": str(m.pk),
                "round_id": str(m.round_id),
                "team_a_id": str(m.team_a_id) if m.team_a_id else None,
                "team_a_name": m.team_a.name if m.team_a else None,
                "team_b_id": str(m.team_b_id) if m.team_b_id else None,
                "team_b_name": m.team_b.name if m.team_b else None,
                "status": m.status,
                "scheduled_at": m.scheduled_at.isoformat() if m.scheduled_at else None,
            }
            for m in matches_qs
        ]

        return Response(
            {
                "results": results,
                "teams": serialized_teams,
                "events": events_list,
                "rounds": serialized_rounds,
                "matches": serialized_matches,
                "history": history,
            }
        )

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
        score = Score.objects.select_related(
            "team",
            "round",
            "criterion",
            "updated_by_user",
            "updated_by_admin",
            "awarded_by",
        ).get(pk=score.pk)
        return Response(serialize_score_item(score), status=201)


class AdminScoreUpdateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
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
        serializer = ScoreWriteSerializer(
            score, data=request.data, partial=partial
        )
        serializer.is_valid(raise_exception=True)
        score = update_score(score, serializer.validated_data, request.user)
        score.refresh_from_db()
        return Response(serialize_score_item(score))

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

    @extend_schema(
        summary="Safely delete a score while round scoring is open (ADMIN only)",
        tags=["Scores"],
        responses={204: OpenApiResponse(description="Score deleted")},
    )
    def delete(self, request, pk):
        score = get_object_or_404(
            Score.objects.select_related("team", "round", "round__event", "criterion"),
            pk=pk,
        )
        delete_score(score, request.user)
        return Response(status=204)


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

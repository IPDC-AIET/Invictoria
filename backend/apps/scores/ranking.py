"""Backend-side ranking and role-filtered exact-score reads."""

from rest_framework.exceptions import PermissionDenied

from apps.common.permissions import is_admin, is_volunteer
from apps.competition.models import Round, RoundCriteria
from apps.teams.models import Team

from .engine import build_rank_rows
from .models import AuthorizedScore, LeaderboardEntry, Score


def _view_leaderboard(event_id=None, round_id=None):
    """Read the database-owned rank-only view (legacy/seeded data)."""
    queryset = LeaderboardEntry.objects.all()
    if event_id:
        queryset = queryset.filter(event_id=event_id)
    if round_id:
        queryset = queryset.filter(round_id=round_id)
    return list(
        queryset.values(
            "event_id", "round_id", "rank_position", "team_id", "team_name", "status"
        )
    )


def _calculated_leaderboard(event_id=None, round_id=None):
    """Rank canonical score rows with the ported weighted/tie-break rules."""
    rounds = Round.objects.filter(status=Round.Status.PUBLISHED)
    if event_id:
        rounds = rounds.filter(event_id=event_id)
    if round_id:
        rounds = rounds.filter(pk=round_id)
    rounds = list(rounds)
    if not rounds:
        return []

    teams = list(Team.objects.filter(event_id__in={round_obj.event_id for round_obj in rounds}))
    scores = list(Score.objects.filter(round__in=rounds).select_related("criterion"))
    if not scores:
        return []

    criteria = list(RoundCriteria.objects.filter(round__in=rounds))
    return build_rank_rows(rounds, teams, scores, criteria)


def public_leaderboard(event_id=None, round_id=None):
    """Return rank/team/status rows calculated from backend-owned score data."""
    return _calculated_leaderboard(event_id, round_id) or _view_leaderboard(
        event_id, round_id
    )


def _visible_team_ids(actor):
    from apps.teams.services import get_team_for_user

    if is_admin(actor):
        return None  # all teams
    if is_volunteer(actor):
        from apps.teams.models import Team

        return list(
            Team.objects.filter(assigned_volunteer_id=actor.pk).values_list("pk", flat=True)
        )
    team = get_team_for_user(actor)
    return [team.pk] if team else []


def exact_scores(actor, *, team_id=None, round_id=None):
    """Return exact score rows only for teams the actor is authorized to see."""
    if actor is None or not getattr(actor, "is_authenticated", False):
        raise PermissionDenied("Authentication is required to view exact scores.")

    visible_ids = _visible_team_ids(actor)
    queryset = AuthorizedScore.objects.all()
    if visible_ids is not None:
        if not visible_ids:
            return []
        queryset = queryset.filter(team_id__in=visible_ids)
    if team_id:
        if visible_ids is not None and team_id not in visible_ids:
            raise PermissionDenied("You may not view this team's exact scores.")
        queryset = queryset.filter(team_id=team_id)
    if round_id:
        queryset = queryset.filter(round_id=round_id)
    return list(
        queryset.values(
            "event_id",
            "round_id",
            "team_id",
            "team_name",
            "criterion_id",
            "criterion_label",
            "points",
            "feedback",
            "updated_at",
        )
    )

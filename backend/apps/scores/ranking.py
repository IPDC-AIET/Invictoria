"""Backend-side public ranking and role-filtered exact-score reads."""

from uuid import UUID

from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.common.permissions import is_admin, is_volunteer

from .models import AuthorizedScore, LeaderboardEntry


def _parse_uuid(value, field_name):
    if value is None:
        return None
    if isinstance(value, UUID):
        return value
    try:
        return UUID(str(value))
    except (TypeError, ValueError, AttributeError) as exc:
        raise ValidationError({field_name: "Must be a valid UUID."}) from exc


def public_leaderboard(event_id=None, round_id=None):
    """Return rank/team/status rows from the database-owned public view.

    The canonical ``leaderboard_public`` view is the only source for public
    ranks. Exact points never enter this response, which makes it safe for the
    agreed 2-second polling strategy.
    """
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


def _visible_team_ids(actor):
    from apps.teams.services import get_team_for_user

    if is_admin(actor) or is_volunteer(actor):
        return None  # admins and volunteers may read exact scores for all teams
    team = get_team_for_user(actor)
    return [team.pk] if team else []


def exact_scores(actor, *, team_id=None, round_id=None):
    """Return exact score rows only for teams the actor is authorized to see."""
    if actor is None or not getattr(actor, "is_authenticated", False):
        raise PermissionDenied("Authentication is required to view exact scores.")

    visible_ids = _visible_team_ids(actor)
    team_uuid = _parse_uuid(team_id, "team_id")
    round_uuid = _parse_uuid(round_id, "round_id")

    queryset = AuthorizedScore.objects.all()
    if visible_ids is not None:
        if not visible_ids:
            return []
        queryset = queryset.filter(team_id__in=visible_ids)
    if team_uuid:
        if visible_ids is not None and team_uuid not in visible_ids:
            raise PermissionDenied("You may not view this team's exact scores.")
        queryset = queryset.filter(team_id=team_uuid)
    if round_uuid:
        queryset = queryset.filter(round_id=round_uuid)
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

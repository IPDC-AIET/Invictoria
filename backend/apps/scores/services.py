"""Score entry/update business rules with server-time locks."""

from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import NotFound, ValidationError

from apps.common.exceptions import Conflict
from apps.common.permissions import is_admin
from apps.common.services import notify_team_members, record_audit
from apps.competition.models import Match, Round, RoundCriteria
from apps.payments.services import get_user_payment_state
from apps.teams.models import Team

from .models import Score


def _get_team(team_id):
    try:
        return Team.objects.get(pk=team_id)
    except Team.DoesNotExist as exc:
        raise NotFound("Team not found.") from exc


def _get_round(round_id):
    try:
        return Round.objects.get(pk=round_id)
    except Round.DoesNotExist as exc:
        raise NotFound("Round not found.") from exc


def resolve_criterion(round_obj, validated_data):
    criterion_id = validated_data.get("criterion_id")
    criterion_key = validated_data.get("criterion_key")
    if criterion_id:
        criterion = RoundCriteria.objects.filter(pk=criterion_id, round=round_obj).first()
        if criterion is None:
            raise ValidationError({"criterion_id": "Criterion does not belong to this round."})
    else:
        criterion = RoundCriteria.objects.filter(
            round=round_obj, criterion_key__iexact=criterion_key, is_active=True
        ).first()
        if criterion is None:
            raise ValidationError({"criterion_key": "Unknown or inactive criterion for this round."})
    return criterion


def ensure_scoring_open(round_obj):
    if round_obj.status != Round.Status.PUBLISHED:
        raise Conflict("Scores can only be entered for a published round.")
    if not round_obj.is_scoring_open:
        raise Conflict("Scoring is closed for this round.")
    now = timezone.now()
    if round_obj.starts_at and now < round_obj.starts_at:
        raise Conflict("This round has not started yet.")
    if round_obj.ends_at and now > round_obj.ends_at:
        raise Conflict("This round has ended.")


def ensure_team_eligible(team, round_obj):
    if team.event_id != round_obj.event_id:
        raise ValidationError({"round_id": "The round belongs to a different event."})
    if team.approval_status != Team.ApprovalStatus.APPROVED:
        raise Conflict("Only approved teams can receive scores.")
    state = get_user_payment_state(team.leader, team=team)
    if not state["payment_verified"]:
        raise Conflict("Only teams with verified payment can receive scores.")


def resolve_match(round_obj, match_id):
    if not match_id:
        return None
    match = Match.objects.filter(pk=match_id, round=round_obj).first()
    if match is None:
        raise ValidationError({"match_id": "Match does not belong to this round."})
    return match


def _validate_points(criterion, points):
    if points > criterion.max_score:
        raise ValidationError(
            {"points": f"Points cannot exceed the criterion maximum of {criterion.max_score}."}
        )
    return points


def _duplicate_query(team, round_obj, criterion, match):
    return Score.objects.filter(
        team=team, round=round_obj, criterion=criterion, match=match
    )


def _actor_fields(actor):
    if is_admin(actor):
        return {
            "awarded_by_id": actor.pk,
            "updated_by_admin_id": actor.pk,
            "updated_by_user_id": None,
        }
    return {
        "awarded_by_id": None,
        "updated_by_admin_id": None,
        "updated_by_user_id": actor.pk,
    }


@transaction.atomic
def create_score(validated_data, actor):
    team = _get_team(validated_data["team_id"])
    round_obj = _get_round(validated_data["round_id"])
    ensure_scoring_open(round_obj)
    ensure_team_eligible(team, round_obj)
    criterion = resolve_criterion(round_obj, validated_data)
    points = _validate_points(criterion, validated_data["points"])
    match = resolve_match(round_obj, validated_data.get("match_id"))

    if _duplicate_query(team, round_obj, criterion, match).exists():
        raise Conflict("A score already exists for this team, round, match and criterion.")

    score = Score(
        team=team,
        round=round_obj,
        criterion=criterion,
        match=match,
        points=points,
        marks=int(points) if points == Decimal(int(points)) else None,
        feedback=validated_data.get("feedback") or None,
        **_actor_fields(actor),
    )
    score.save()
    record_audit(
        actor,
        "SCORE_CREATED",
        target_team=team,
        changes={
            "score_id": str(score.pk),
            "round_id": str(round_obj.pk),
            "criterion": criterion.criterion_key,
            "points": str(points),
        },
    )
    notify_team_members(
        team,
        notification_type="SCORE",
        title="Score recorded",
        body=f"A score was recorded for round {round_obj.name}.",
        event=round_obj.event,
        related_id=score.pk,
    )
    return score


@transaction.atomic
def update_score(score, validated_data, actor):
    ensure_scoring_open(score.round)
    ensure_team_eligible(score.team, score.round)

    changes = {
        "round_id": str(score.round_id),
        "criterion": score.criterion.criterion_key,
    }
    if "points" in validated_data:
        changes["previous_points"] = str(score.points)
        score.points = _validate_points(score.criterion, validated_data["points"])
        score.marks = int(score.points) if score.points == Decimal(int(score.points)) else None
        changes["points"] = str(score.points)
    if "feedback" in validated_data:
        score.feedback = validated_data["feedback"] or None
        changes["feedback"] = score.feedback
    if "match_id" in validated_data:
        score.match = resolve_match(score.round, validated_data["match_id"])
        changes["match_id"] = str(score.match_id) if score.match_id else None

    actor_fields = _actor_fields(actor)
    for field, value in actor_fields.items():
        setattr(score, field, value)
    update_fields = ["points", "marks", "feedback", "match", "updated_at", *actor_fields]
    score.save(update_fields=update_fields)

    record_audit(
        actor,
        "SCORE_UPDATED",
        target_team=score.team,
        changes={"score_id": str(score.pk), **changes},
    )
    notify_team_members(
        score.team,
        notification_type="SCORE",
        title="Score updated",
        body=f"A score was updated for round {score.round.name}.",
        event=score.round.event,
        related_id=score.pk,
    )
    return score


@transaction.atomic
def delete_score(score, actor):
    if score.round.event and score.round.event.is_completed:
        raise Conflict("Scores on a completed event cannot be deleted.")
    ensure_scoring_open(score.round)
    record_audit(
        actor,
        "SCORE_DELETED",
        target_team=score.team,
        changes={
            "score_id": str(score.pk),
            "round_id": str(score.round_id),
            "criterion": score.criterion.criterion_key if score.criterion else None,
            "points": str(score.points),
        },
    )
    score.delete()

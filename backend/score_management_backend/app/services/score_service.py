from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

from app.repositories import (
    ConfigRepository,
    RoundRepository,
    ScoreRepository,
    TeamRepository,
)
from app.schemas import (
    Actor,
    JudgeAggregation,
    RoundConfig,
    ScoreCreateRequest,
    ScoreRecord,
    ScoreResponse,
    ScoreUpdateRequest,
    UserRole,
)
from app.services.errors import (
    ConflictError,
    ForbiddenError,
    NotFoundError,
    ValidationError,
    quantize_score,
)


def _to_response(record: ScoreRecord) -> ScoreResponse:
    return ScoreResponse(
        score_id=record.score_id,
        team_id=record.team_id,
        round_id=record.round_id,
        judge_id=record.judge_id,
        criteria_scores={k: float(v) for k, v in record.criteria_scores.items()},
        total_score=float(record.total_score),
        is_published=record.is_published,
        created_at=record.created_at,
        updated_at=record.updated_at,
    )


class ScoreService:
    """Handles admin-only score creation, updates, validation, and backend calculations."""

    def __init__(
        self,
        config_repo: ConfigRepository,
        team_repo: TeamRepository,
        round_repo: RoundRepository,
        score_repo: ScoreRepository,
    ) -> None:
        self._config_repo = config_repo
        self._team_repo = team_repo
        self._round_repo = round_repo
        self._score_repo = score_repo

    @staticmethod
    def _require_admin(actor: Actor | None) -> Actor:
        if actor is None or actor.role != UserRole.ADMIN:
            raise ForbiddenError("Admin privileges are required.")
        return actor

    def _validate_team_and_round(self, team_id: str, round_id: str) -> RoundConfig:
        team = self._team_repo.get_team(team_id)
        if team is None:
            raise NotFoundError(f"Team '{team_id}' not found.")
        if not team.is_active:
            raise ValidationError(f"Team '{team_id}' is inactive or disqualified.")

        round_cfg = self._round_repo.get_round(round_id)
        if round_cfg is None:
            raise NotFoundError(f"Round '{round_id}' not found.")
        if not round_cfg.is_scoring_open:
            raise ValidationError(f"Scoring is closed for round '{round_id}'.")

        return round_cfg

    @staticmethod
    def _validate_and_compute(
        raw_scores: dict[str, float], round_cfg: RoundConfig
    ) -> tuple[dict[str, Decimal], Decimal]:
        criteria_map = {c.criterion_id: c for c in round_cfg.criteria}
        expected_ids = set(criteria_map.keys())
        provided_ids = set(raw_scores.keys())

        unknown = provided_ids - expected_ids
        if unknown:
            raise ValidationError(f"Unknown criteria: {sorted(unknown)}")

        missing = expected_ids - provided_ids
        if missing:
            raise ValidationError(f"Missing required criteria: {sorted(missing)}")

        normalized: dict[str, Decimal] = {}
        total = Decimal("0")

        for criterion_id, criterion in criteria_map.items():
            score_val = quantize_score(Decimal(str(raw_scores[criterion_id])))
            if score_val < Decimal("0") or score_val > criterion.max_score:
                raise ValidationError(
                    f"Score for '{criterion_id}' must be between 0 and {criterion.max_score}."
                )
            normalized[criterion_id] = score_val
            total += score_val * criterion.weight

        return normalized, quantize_score(total)

    def create_score(
        self, payload: ScoreCreateRequest, actor: Actor | None
    ) -> ScoreResponse:
        admin = self._require_admin(actor)
        config = self._config_repo.get_config()
        round_cfg = self._validate_team_and_round(payload.team_id, payload.round_id)

        judge_key: str | None = None
        if config.judge_aggregation != JudgeAggregation.SINGLE_ENTRY:
            if not payload.judge_id:
                raise ValidationError(
                    "judge_id is required when multi-judge scoring is enabled."
                )
            judge_key = payload.judge_id

        existing = self._score_repo.find_duplicate(
            team_id=payload.team_id,
            round_id=payload.round_id,
            judge_id=judge_key,
        )
        if existing is not None:
            raise ConflictError(
                f"Duplicate score entry exists for team '{payload.team_id}' in round '{payload.round_id}'."
            )

        criteria_scores, total_score = self._validate_and_compute(
            payload.criteria_scores, round_cfg
        )

        now = datetime.now(timezone.utc)
        record = ScoreRecord(
            score_id=str(uuid4()),
            team_id=payload.team_id,
            round_id=payload.round_id,
            judge_id=judge_key,
            criteria_scores=criteria_scores,
            total_score=total_score,
            is_published=payload.is_published,
            created_by=admin.user_id,
            updated_by=admin.user_id,
            created_at=now,
            updated_at=now,
        )
        saved = self._score_repo.create_score(record)
        return _to_response(saved)

    def update_score(
        self, score_id: str, payload: ScoreUpdateRequest, actor: Actor | None
    ) -> ScoreResponse:
        admin = self._require_admin(actor)
        existing = self._score_repo.get_score(score_id)
        if existing is None:
            raise NotFoundError(f"Score '{score_id}' not found.")

        round_cfg = self._validate_team_and_round(existing.team_id, existing.round_id)

        if payload.criteria_scores is None and payload.is_published is None:
            raise ValidationError("At least one field must be provided for update.")

        criteria_scores = existing.criteria_scores
        total_score = existing.total_score
        if payload.criteria_scores is not None:
            criteria_scores, total_score = self._validate_and_compute(
                payload.criteria_scores, round_cfg
            )

        updated = existing.model_copy(
            update={
                "criteria_scores": criteria_scores,
                "total_score": total_score,
                "is_published": (
                    payload.is_published
                    if payload.is_published is not None
                    else existing.is_published
                ),
                "updated_by": admin.user_id,
                "updated_at": datetime.now(timezone.utc),
            }
        )
        saved = self._score_repo.update_score(updated)
        return _to_response(saved)

    def list_scores(
        self,
        actor: Actor | None,
        *,
        team_id: str | None = None,
        round_id: str | None = None,
        include_unpublished: bool = False,
    ) -> list[ScoreResponse]:
        is_admin = actor is not None and actor.role == UserRole.ADMIN
        if include_unpublished and not is_admin:
            raise ForbiddenError("Only admins can access unpublished score data.")

        published_rounds = {
            r.round_id for r in self._round_repo.list_rounds() if r.is_published
        }
        records = self._score_repo.list_scores(
            team_id=team_id,
            round_id=round_id,
            published_only=not include_unpublished,
        )

        if not include_unpublished:
            records = [r for r in records if r.round_id in published_rounds]

        return [_to_response(r) for r in records]

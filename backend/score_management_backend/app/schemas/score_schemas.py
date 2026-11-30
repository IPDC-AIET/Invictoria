from datetime import datetime
from decimal import Decimal
from enum import Enum
import math
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class UserRole(str, Enum):
    ADMIN = "admin"
    PARTICIPANT = "participant"
    PUBLIC = "public"


class Actor(BaseModel):
    user_id: str
    role: UserRole


class CriterionConfig(BaseModel):
    criterion_id: str
    name: str
    max_score: Decimal = Field(..., gt=Decimal("0"))
    weight: Decimal = Field(default=Decimal("1"), gt=Decimal("0"))


class RoundConfig(BaseModel):
    round_id: str
    name: str
    order: int = Field(..., ge=1)
    criteria: list[CriterionConfig]
    is_scoring_open: bool = True
    is_published: bool = False


class TieBreakRule(BaseModel):
    kind: Literal["round", "criterion"]
    target_id: str


class JudgeAggregation(str, Enum):
    SINGLE_ENTRY = "single_entry"
    AVERAGE = "average"
    SUM = "sum"


class CompetitionConfig(BaseModel):
    competition_id: str
    is_leaderboard_public: bool = True
    judge_aggregation: JudgeAggregation = JudgeAggregation.SINGLE_ENTRY
    tie_break_rules: list[TieBreakRule] = Field(default_factory=list)


class TeamRecord(BaseModel):
    team_id: str
    team_name: str
    is_active: bool = True


class ScoreRecord(BaseModel):
    score_id: str
    team_id: str
    round_id: str
    judge_id: str | None = None
    criteria_scores: dict[str, Decimal]
    total_score: Decimal
    is_published: bool = False
    created_by: str
    updated_by: str
    created_at: datetime
    updated_at: datetime


class ScoreCreateRequest(BaseModel):
    team_id: str = Field(..., min_length=1)
    round_id: str = Field(..., min_length=1)
    judge_id: str | None = None
    criteria_scores: dict[str, float] = Field(..., min_length=1)
    is_published: bool = False

    @field_validator("criteria_scores")
    @classmethod
    def validate_finite_scores(cls, value: dict[str, float]) -> dict[str, float]:
        for criterion_id, score in value.items():
            if not math.isfinite(score):
                raise ValueError(f"Score for '{criterion_id}' must be a finite number.")
        return value


class ScoreUpdateRequest(BaseModel):
    criteria_scores: dict[str, float] | None = Field(default=None, min_length=1)
    is_published: bool | None = None

    @field_validator("criteria_scores")
    @classmethod
    def validate_finite_scores(
        cls, value: dict[str, float] | None
    ) -> dict[str, float] | None:
        if value is None:
            return value
        for criterion_id, score in value.items():
            if not math.isfinite(score):
                raise ValueError(f"Score for '{criterion_id}' must be a finite number.")
        return value


class ScoreResponse(BaseModel):
    score_id: str
    team_id: str
    round_id: str
    judge_id: str | None
    criteria_scores: dict[str, float]
    total_score: float
    is_published: bool
    created_at: datetime
    updated_at: datetime


class LeaderboardEntry(BaseModel):
    rank: int
    team_id: str
    team_name: str
    total_score: float
    round_scores: dict[str, float]
    rounds_scored: int
    has_scores: bool


class LeaderboardResponse(BaseModel):
    competition_id: str
    round_id: str | None
    includes_unpublished: bool
    generated_at: datetime
    entries: list[LeaderboardEntry]

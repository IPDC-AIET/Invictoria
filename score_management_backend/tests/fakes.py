from decimal import Decimal

from app.schemas import (
    CompetitionConfig,
    CriterionConfig,
    RoundConfig,
    ScoreRecord,
    TeamRecord,
    TieBreakRule,
)


class InMemoryRepos:
    """In-memory repository fake for testing without creating any database."""

    def __init__(self) -> None:
        self.config = CompetitionConfig(
            competition_id="hack-2026",
            is_leaderboard_public=True,
            tie_break_rules=[TieBreakRule(kind="criterion", target_id="innovation")],
        )
        self.teams: dict[str, TeamRecord] = {
            "t1": TeamRecord(team_id="t1", team_name="Alpha"),
            "t2": TeamRecord(team_id="t2", team_name="Beta"),
            "t3": TeamRecord(team_id="t3", team_name="Gamma"),
            "t4": TeamRecord(team_id="t4", team_name="Delta"),
            "t_inactive": TeamRecord(
                team_id="t_inactive", team_name="Disqualified", is_active=False
            ),
        }
        self.rounds: dict[str, RoundConfig] = {
            "r1": RoundConfig(
                round_id="r1",
                name="Round 1",
                order=1,
                is_scoring_open=True,
                is_published=True,
                criteria=[
                    CriterionConfig(
                        criterion_id="innovation",
                        name="Innovation",
                        max_score=Decimal("50"),
                    ),
                    CriterionConfig(
                        criterion_id="execution",
                        name="Execution",
                        max_score=Decimal("50"),
                    ),
                ],
            ),
            "r2": RoundConfig(
                round_id="r2",
                name="Finals",
                order=2,
                is_scoring_open=True,
                is_published=False,
                criteria=[
                    CriterionConfig(
                        criterion_id="innovation",
                        name="Innovation",
                        max_score=Decimal("50"),
                    ),
                    CriterionConfig(
                        criterion_id="execution",
                        name="Execution",
                        max_score=Decimal("50"),
                    ),
                ],
            ),
        }
        self.scores: dict[str, ScoreRecord] = {}

    def get_config(self) -> CompetitionConfig:
        return self.config

    def get_team(self, team_id: str) -> TeamRecord | None:
        return self.teams.get(team_id)

    def list_active_teams(self) -> list[TeamRecord]:
        return [t for t in self.teams.values() if t.is_active]

    def get_round(self, round_id: str) -> RoundConfig | None:
        return self.rounds.get(round_id)

    def list_rounds(self) -> list[RoundConfig]:
        return list(self.rounds.values())

    def get_score(self, score_id: str) -> ScoreRecord | None:
        return self.scores.get(score_id)

    def find_duplicate(
        self, team_id: str, round_id: str, judge_id: str | None = None
    ) -> ScoreRecord | None:
        for s in self.scores.values():
            if s.team_id == team_id and s.round_id == round_id and s.judge_id == judge_id:
                return s
        return None

    def create_score(self, record: ScoreRecord) -> ScoreRecord:
        self.scores[record.score_id] = record
        return record

    def update_score(self, record: ScoreRecord) -> ScoreRecord:
        self.scores[record.score_id] = record
        return record

    def list_scores(
        self,
        *,
        team_id: str | None = None,
        round_id: str | None = None,
        published_only: bool = True,
    ) -> list[ScoreRecord]:
        result = list(self.scores.values())
        if team_id is not None:
            result = [s for s in result if s.team_id == team_id]
        if round_id is not None:
            result = [s for s in result if s.round_id == round_id]
        if published_only:
            result = [s for s in result if s.is_published]
        return result

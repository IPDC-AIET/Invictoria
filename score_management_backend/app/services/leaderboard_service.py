from collections import defaultdict
from datetime import datetime, timezone
from decimal import Decimal

from app.repositories import (
    ConfigRepository,
    RoundRepository,
    ScoreRepository,
    TeamRepository,
)
from app.schemas import (
    Actor,
    JudgeAggregation,
    LeaderboardEntry,
    LeaderboardResponse,
    ScoreRecord,
    UserRole,
)
from app.services.errors import ForbiddenError, NotFoundError, quantize_score


class LeaderboardService:
    """Computes leaderboard totals, tie-break ordering, ranking, and visibility filtering."""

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

    def get_leaderboard(
        self,
        actor: Actor | None,
        *,
        round_id: str | None = None,
        include_unpublished: bool = False,
    ) -> LeaderboardResponse:
        config = self._config_repo.get_config()
        is_admin = actor is not None and actor.role == UserRole.ADMIN

        if include_unpublished and not is_admin:
            raise ForbiddenError("Only admins can view unpublished leaderboard data.")
        if not config.is_leaderboard_public and not is_admin:
            raise ForbiddenError("Leaderboard visibility is currently restricted.")

        all_rounds = self._round_repo.list_rounds()
        round_map = {r.round_id: r for r in all_rounds}

        if round_id is not None:
            target_round = round_map.get(round_id)
            if target_round is None:
                raise NotFoundError(f"Round '{round_id}' not found.")
            if not include_unpublished and not target_round.is_published:
                raise ForbiddenError(f"Round '{round_id}' results are not published yet.")
            allowed_round_ids = {round_id}
        else:
            allowed_round_ids = {
                r.round_id
                for r in all_rounds
                if include_unpublished or r.is_published
            }

        scores = self._score_repo.list_scores(
            round_id=round_id,
            published_only=not include_unpublished,
        )
        visible_scores = [s for s in scores if s.round_id in allowed_round_ids]

        grouped: dict[str, dict[str, list[ScoreRecord]]] = defaultdict(
            lambda: defaultdict(list)
        )
        for score in visible_scores:
            grouped[score.team_id][score.round_id].append(score)

        teams = self._team_repo.list_active_teams()
        computed_rows: list[tuple[tuple[Decimal, ...], str, LeaderboardEntry]] = []

        for team in teams:
            team_rounds = grouped.get(team.team_id, {})
            round_totals: dict[str, Decimal] = {}
            criteria_totals: dict[str, Decimal] = defaultdict(lambda: Decimal("0"))

            for r_id, entries in team_rounds.items():
                count = Decimal(len(entries))
                if config.judge_aggregation == JudgeAggregation.AVERAGE and count > 0:
                    r_total = quantize_score(
                        sum((e.total_score for e in entries), Decimal("0")) / count
                    )
                    for e in entries:
                        for c_id, c_val in e.criteria_scores.items():
                            criteria_totals[c_id] += c_val / count
                else:
                    r_total = quantize_score(
                        sum((e.total_score for e in entries), Decimal("0"))
                    )
                    for e in entries:
                        for c_id, c_val in e.criteria_scores.items():
                            criteria_totals[c_id] += c_val
                round_totals[r_id] = r_total

            overall_total = quantize_score(sum(round_totals.values(), Decimal("0")))
            tie_values = []
            for rule in config.tie_break_rules:
                if rule.kind == "round":
                    tie_values.append(round_totals.get(rule.target_id, Decimal("0")))
                else:
                    tie_values.append(
                        quantize_score(criteria_totals.get(rule.target_id, Decimal("0")))
                    )

            rank_key = (overall_total, *tie_values)
            entry = LeaderboardEntry(
                rank=0,
                team_id=team.team_id,
                team_name=team.team_name,
                total_score=float(overall_total),
                round_scores={k: float(v) for k, v in round_totals.items()},
                rounds_scored=len(round_totals),
                has_scores=len(round_totals) > 0,
            )
            computed_rows.append((rank_key, team.team_name.lower(), entry))

        # Deterministic sort: team_name ASC first, then rank_key DESC (Python sort is stable)
        computed_rows.sort(key=lambda row: row[1])
        computed_rows.sort(key=lambda row: row[0], reverse=True)

        ranked_entries: list[LeaderboardEntry] = []
        prev_key: tuple[Decimal, ...] | None = None
        current_rank = 0

        for idx, (rank_key, _, entry) in enumerate(computed_rows):
            if rank_key != prev_key:
                current_rank = idx + 1
                prev_key = rank_key
            ranked_entries.append(entry.model_copy(update={"rank": current_rank}))

        return LeaderboardResponse(
            competition_id=config.competition_id,
            round_id=round_id,
            includes_unpublished=include_unpublished,
            generated_at=datetime.now(timezone.utc),
            entries=ranked_entries,
        )

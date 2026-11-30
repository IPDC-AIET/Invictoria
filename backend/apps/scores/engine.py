"""Backend-calculated scoring rules ported from ``score_management_backend``.

The prototype scored whole team/round submissions with weighted criteria and
explicit tie-breaks.  The canonical database stores one row per criterion, so
this module applies the same rules to those rows before the rank-only leaderboard
is serialized.  Exact scores are never added to the public response.
"""

from collections import defaultdict
from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP

TWO_PLACES = Decimal("0.01")


def quantize_score(value):
    """Normalize a score to two decimal places using half-up rounding."""
    return Decimal(value).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


@dataclass(frozen=True)
class RankedRow:
    """Internal ranking candidate; never serialized directly."""

    event_id: object
    round_id: object
    team_id: object
    team_name: str
    status: str
    sort_key: tuple
    name_key: str
    rank_position: int = 0


def weighted_total(points_by_criterion, criteria_by_id):
    """Calculate one team/round total from raw points and criterion weights."""
    total = Decimal("0")
    for criterion_id, points in points_by_criterion.items():
        criterion = criteria_by_id.get(str(criterion_id))
        weight = Decimal(criterion.weight) if criterion is not None else Decimal("1")
        total += Decimal(points) * weight
    return quantize_score(total)


def criterion_totals(points_by_criterion):
    """Return stable per-criterion totals used as deterministic tie-breaks."""
    totals = defaultdict(lambda: Decimal("0"))
    for criterion_id, points in points_by_criterion.items():
        totals[str(criterion_id)] += Decimal(points)
    return {key: quantize_score(value) for key, value in totals.items()}


def rank_rows(rows):
    """Apply competition ranking (1, 2, 2, 4) to pre-sorted candidates."""
    # Sort by score/tie values descending, then team name ascending for a
    # deterministic order when every tie-break value is also equal.
    ordered = sorted(rows, key=lambda row: row.name_key)
    ordered.sort(key=lambda row: row.sort_key, reverse=True)

    ranked = []
    previous_key = None
    for index, row in enumerate(ordered, start=1):
        if row.sort_key != previous_key:
            current_rank = index
            previous_key = row.sort_key
        ranked.append(
            {
                "event_id": row.event_id,
                "round_id": row.round_id,
                "rank_position": current_rank,
                "team_id": row.team_id,
                "team_name": row.team_name,
                "status": row.status,
            }
        )
    return ranked


def build_rank_rows(rounds, teams, score_rows, criteria_rows):
    """Build rank-only rows from canonical ``scores`` rows.

    ``rounds`` and ``teams`` are Django model instances.  ``score_rows`` only
    needs ``team_id``, ``round_id``, ``criterion_id`` and ``points``; keeping
    this function data-driven makes it reusable by both views and services.
    """
    criteria_by_round = defaultdict(dict)
    tie_break_order = defaultdict(list)
    for criterion in criteria_rows:
        criteria_by_round[criterion.round_id][str(criterion.pk)] = criterion
        if criterion.is_active:
            tie_break_order[criterion.round_id].append(criterion)

    for order in tie_break_order.values():
        order.sort(key=lambda item: (-item.weight, item.sort_order, item.criterion_key))

    points_by_team_round = defaultdict(lambda: defaultdict(lambda: defaultdict(Decimal)))
    for score in score_rows:
        points_by_team_round[str(score.team_id)][str(score.round_id)][
            str(score.criterion_id)
        ] += Decimal(score.points)

    rows = []
    for round_obj in rounds:
        round_criteria = criteria_by_round.get(round_obj.pk, {})
        tie_break_criteria = tie_break_order.get(round_obj.pk, [])
        for team in teams:
            if team.event_id != round_obj.event_id:
                continue
            team_points = points_by_team_round.get(str(team.pk), {}).get(
                str(round_obj.pk), {}
            )
            total = weighted_total(team_points, round_criteria)
            totals_by_criterion = criterion_totals(team_points)
            tie_values = tuple(
                totals_by_criterion.get(str(criterion.pk), Decimal("0"))
                for criterion in tie_break_criteria
            )
            rows.append(
                RankedRow(
                    event_id=round_obj.event_id,
                    round_id=round_obj.pk,
                    team_id=team.pk,
                    team_name=team.name,
                    status=team.approval_status,
                    sort_key=(total, *tie_values),
                    name_key=team.name.lower(),
                )
            )

    ranked = rank_rows(rows)
    ranked.sort(
        key=lambda row: (
            str(row["event_id"]),
            str(row["round_id"]),
            row["rank_position"],
            row["team_name"].lower(),
        )
    )
    return ranked

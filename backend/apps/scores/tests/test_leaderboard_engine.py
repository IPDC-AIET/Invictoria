"""Tests for the database-owned, rank-only public leaderboard."""

from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from apps.scores.models import Score
from tests.factories import (
    make_admin,
    make_criterion,
    make_event,
    make_leaderboard_row,
    make_round,
    make_team,
    make_user,
)

pytestmark = pytest.mark.django_db


def data(response):
    return response.json()["data"]


def test_public_leaderboard_uses_database_ranks_and_hides_exact_scores():
    event = make_event()
    round_obj = make_round(event)
    logic = make_criterion(
        round_obj,
        criterion_key="logic",
        label="Logic",
        max_score=20,
        weight=2,
        sort_order=1,
    )
    delivery = make_criterion(
        round_obj,
        criterion_key="delivery",
        label="Delivery",
        max_score=20,
        weight=1,
        sort_order=2,
    )

    teams = {
        label: make_team(event, leader=make_user(), name=f"Weighted Team {label}")
        for label in ("A", "B", "C")
    }
    admin = make_admin()

    for team, criterion, points in (
        (teams["A"], logic, Decimal("10.00")),
        (teams["A"], delivery, Decimal("0.00")),
        (teams["B"], logic, Decimal("5.00")),
        (teams["B"], delivery, Decimal("10.00")),
    ):
        Score.objects.create(
            team=team,
            round=round_obj,
            criterion=criterion,
            points=points,
            awarded_by=admin,
        )

    make_leaderboard_row(teams["A"], round_obj, rank=1)
    make_leaderboard_row(teams["B"], round_obj, rank=1)
    make_leaderboard_row(teams["C"], round_obj, rank=3)

    response = APIClient().get(f"/api/v1/leaderboard?event_id={event.pk}")

    assert response.status_code == 200
    rows = data(response)
    ranks_by_team = {row["team_id"]: row["rank"] for row in rows}
    assert ranks_by_team == {
        str(teams["A"].pk): 1,
        str(teams["B"].pk): 1,
        str(teams["C"].pk): 3,
    }
    assert all("points" not in row and "feedback" not in row for row in rows)

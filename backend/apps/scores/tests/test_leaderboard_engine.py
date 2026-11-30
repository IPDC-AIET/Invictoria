"""Tests for the weighted scoring and tie-break rules ported into Django."""

from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from apps.scores.models import Score
from tests.factories import make_admin, make_criterion, make_event, make_round, make_team, make_user

pytestmark = pytest.mark.django_db


def data(response):
    return response.json()["data"]


def test_public_leaderboard_uses_weights_and_tie_breaks():
    event = make_event()
    round_obj = make_round(event)
    logic = make_criterion(
        round_obj, criterion_key="logic", label="Logic", max_score=20, weight=2, sort_order=1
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

    response = APIClient().get("/api/v1/leaderboard")

    assert response.status_code == 200
    rows = data(response)
    # Totals tie at 20; the higher-weight Logic criterion breaks the tie.
    assert [row["rank"] for row in rows] == [1, 2, 3]
    assert [row["team_id"] for row in rows] == [
        str(teams["A"].pk),
        str(teams["B"].pk),
        str(teams["C"].pk),
    ]
    assert all("points" not in row and "feedback" not in row for row in rows)

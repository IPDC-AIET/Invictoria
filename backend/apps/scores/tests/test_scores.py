"""Score entry, exact-score privacy and rank-only leaderboard tests."""

import pytest
from rest_framework.test import APIClient

from apps.competition.models import Round
from apps.payments.models import MemberPayment, PaymentConfig
from apps.scores.models import Score
from apps.teams.models import Team
from apps.users.models import User
from tests.factories import (
    make_admin,
    make_criterion,
    make_event,
    make_exact_score_row,
    make_leaderboard_row,
    make_payment,
    make_payment_configs,
    make_round,
    make_team,
    make_user,
)

pytestmark = pytest.mark.django_db


def data(response):
    return response.json()["data"]


def error(response):
    return response.json()["error"]


def as_user(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def scoring_setup():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    team = make_team(event, leader=leader)
    team.approval_status = Team.ApprovalStatus.APPROVED
    team.save(update_fields=["approval_status"])
    make_payment(
        event,
        team,
        leader,
        status=MemberPayment.Status.VERIFIED,
        payment_type=PaymentConfig.PaymentType.SOLO,
    )
    round_obj = make_round(event)
    criterion = make_criterion(round_obj)
    return event, team, leader, round_obj, criterion


def score_payload(team, round_obj, criterion, points="15.00"):
    return {
        "team_id": str(team.pk),
        "round_id": str(round_obj.pk),
        "criterion_key": criterion.criterion_key,
        "points": points,
    }


def test_admin_can_create_and_update_a_score():
    event, team, leader, round_obj, criterion = scoring_setup()
    admin = make_admin()

    create = as_user(admin).post(
        "/api/v1/admin/scores",
        score_payload(team, round_obj, criterion),
        format="json",
    )
    assert create.status_code == 201
    score = Score.objects.get(pk=data(create)["id"])
    assert str(score.points) == "15.00"
    assert score.awarded_by_id == admin.pk

    duplicate = as_user(admin).post(
        "/api/v1/admin/scores",
        score_payload(team, round_obj, criterion),
        format="json",
    )
    assert duplicate.status_code == 409

    update = as_user(admin).patch(
        f"/api/v1/admin/scores/{score.pk}", {"points": "19.00"}, format="json"
    )
    assert update.status_code == 200
    score.refresh_from_db()
    assert str(score.points) == "19.00"


def test_score_cannot_exceed_criterion_maximum():
    event, team, leader, round_obj, criterion = scoring_setup()

    response = as_user(make_admin()).post(
        "/api/v1/admin/scores",
        score_payload(team, round_obj, criterion, points="25.00"),
        format="json",
    )

    assert response.status_code == 400
    assert "points" in error(response)["details"]


def test_score_entry_requires_approved_and_paid_team():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    team = make_team(event, leader=leader)
    round_obj = make_round(event)
    criterion = make_criterion(round_obj)

    response = as_user(make_admin()).post(
        "/api/v1/admin/scores",
        score_payload(team, round_obj, criterion),
        format="json",
    )

    assert response.status_code == 409
    assert "approved" in error(response)["message"]


def test_score_entry_is_blocked_when_scoring_is_closed():
    event, team, leader, round_obj, criterion = scoring_setup()
    round_obj.is_scoring_open = False
    round_obj.save(update_fields=["is_scoring_open"])

    response = as_user(make_admin()).post(
        "/api/v1/admin/scores",
        score_payload(team, round_obj, criterion),
        format="json",
    )

    assert response.status_code == 409
    assert "closed" in error(response)["message"]


def test_public_leaderboard_is_rank_only():
    event, team, leader, round_obj, criterion = scoring_setup()
    make_leaderboard_row(team, round_obj, rank=1)

    response = APIClient().get(f"/api/v1/leaderboard?event_id={event.pk}")

    assert response.status_code == 200
    row = data(response)[0]
    assert row["rank"] == 1
    assert row["team_name"] == team.name
    assert "points" not in row
    assert "feedback" not in row


def test_exact_scores_are_filtered_by_actor():
    event, team, leader, round_obj, criterion = scoring_setup()
    other_team = make_team(event, leader=make_user())
    make_exact_score_row(team, round_obj, criterion)
    make_exact_score_row(other_team, round_obj, criterion)

    own = as_user(leader).get("/api/v1/scores/own")
    admin = as_user(make_admin()).get("/api/v1/scores/own")
    volunteer = make_user(role=User.Role.VOLUNTEER)
    volunteer.assigned_teams  # ensure related manager exists
    team.assigned_volunteer = volunteer
    team.save(update_fields=["assigned_volunteer"])
    assigned = as_user(volunteer).get("/api/v1/scores/own")
    denied = as_user(leader).get(f"/api/v1/scores/own?team_id={other_team.pk}")

    assert own.status_code == 200
    assert {row["team_id"] for row in data(own)} == {str(team.pk)}
    assert admin.status_code == 200
    assert len(data(admin)) == 2
    assert {row["team_id"] for row in data(assigned)} == {str(team.pk)}
    assert denied.status_code == 403


def test_unassigned_volunteer_sees_no_exact_scores():
    event, team, leader, round_obj, criterion = scoring_setup()
    make_exact_score_row(team, round_obj, criterion)

    response = as_user(make_user(role=User.Role.VOLUNTEER)).get(
        "/api/v1/scores/own"
    )

    assert response.status_code == 200
    assert data(response) == []

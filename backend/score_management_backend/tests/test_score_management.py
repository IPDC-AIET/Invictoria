from fastapi.testclient import TestClient
import pytest

from app.api import get_leaderboard_service, get_score_service
from app.services import LeaderboardService, ScoreService
from main import create_app
from tests.fakes import InMemoryRepos

ADMIN_HEADERS = {"x-user-id": "admin-1", "x-user-role": "admin"}
USER_HEADERS = {"x-user-id": "user-1", "x-user-role": "participant"}


@pytest.fixture()
def ctx():
    repos = InMemoryRepos()
    score_svc = ScoreService(repos, repos, repos, repos)
    lb_svc = LeaderboardService(repos, repos, repos, repos)

    app = create_app()
    app.dependency_overrides[get_score_service] = lambda: score_svc
    app.dependency_overrides[get_leaderboard_service] = lambda: lb_svc
    return TestClient(app), repos


def test_admin_only_score_creation_and_update(ctx):
    client, _ = ctx
    payload = {
        "team_id": "t1",
        "round_id": "r1",
        "criteria_scores": {"innovation": 40, "execution": 35},
        "is_published": True,
    }

    assert client.post("/api/v1/scores", json=payload).status_code == 401
    assert (
        client.post("/api/v1/scores", json=payload, headers=USER_HEADERS).status_code
        == 403
    )

    created = client.post("/api/v1/scores", json=payload, headers=ADMIN_HEADERS)
    assert created.status_code == 201
    data = created.json()
    assert data["total_score"] == 75.0

    # Non-admin cannot update
    assert (
        client.put(
            f"/api/v1/scores/{data['score_id']}",
            json={"criteria_scores": {"innovation": 45, "execution": 45}},
            headers=USER_HEADERS,
        ).status_code
        == 403
    )

    updated = client.put(
        f"/api/v1/scores/{data['score_id']}",
        json={"criteria_scores": {"innovation": 45, "execution": 45}},
        headers=ADMIN_HEADERS,
    )
    assert updated.status_code == 200
    assert updated.json()["total_score"] == 90.0


def test_validation_team_round_range_and_duplicates(ctx):
    client, _ = ctx

    assert (
        client.post(
            "/api/v1/scores",
            json={
                "team_id": "missing",
                "round_id": "r1",
                "criteria_scores": {"innovation": 10, "execution": 10},
            },
            headers=ADMIN_HEADERS,
        ).status_code
        == 404
    )

    assert (
        client.post(
            "/api/v1/scores",
            json={
                "team_id": "t_inactive",
                "round_id": "r1",
                "criteria_scores": {"innovation": 10, "execution": 10},
            },
            headers=ADMIN_HEADERS,
        ).status_code
        == 422
    )

    assert (
        client.post(
            "/api/v1/scores",
            json={
                "team_id": "t1",
                "round_id": "r99",
                "criteria_scores": {"innovation": 10, "execution": 10},
            },
            headers=ADMIN_HEADERS,
        ).status_code
        == 404
    )

    assert (
        client.post(
            "/api/v1/scores",
            json={
                "team_id": "t1",
                "round_id": "r1",
                "criteria_scores": {"innovation": -1, "execution": 10},
            },
            headers=ADMIN_HEADERS,
        ).status_code
        == 422
    )

    assert (
        client.post(
            "/api/v1/scores",
            json={
                "team_id": "t1",
                "round_id": "r1",
                "criteria_scores": {"innovation": 50.01, "execution": 10},
            },
            headers=ADMIN_HEADERS,
        ).status_code
        == 422
    )

    assert (
        client.post(
            "/api/v1/scores",
            json={
                "team_id": "t1",
                "round_id": "r1",
                "criteria_scores": {"innovation": 20},
            },
            headers=ADMIN_HEADERS,
        ).status_code
        == 422
    )

    valid = {
        "team_id": "t1",
        "round_id": "r1",
        "criteria_scores": {"innovation": 20, "execution": 20},
    }
    assert client.post("/api/v1/scores", json=valid, headers=ADMIN_HEADERS).status_code == 201
    assert client.post("/api/v1/scores", json=valid, headers=ADMIN_HEADERS).status_code == 409


def test_ties_zero_scores_and_max_scores(ctx):
    client, _ = ctx

    assert (
        client.post(
            "/api/v1/scores",
            json={
                "team_id": "t1",
                "round_id": "r1",
                "criteria_scores": {"innovation": 50, "execution": 50},
                "is_published": True,
            },
            headers=ADMIN_HEADERS,
        ).status_code
        == 201
    )
    assert (
        client.post(
            "/api/v1/scores",
            json={
                "team_id": "t2",
                "round_id": "r1",
                "criteria_scores": {"innovation": 40, "execution": 40},
                "is_published": True,
            },
            headers=ADMIN_HEADERS,
        ).status_code
        == 201
    )
    assert (
        client.post(
            "/api/v1/scores",
            json={
                "team_id": "t3",
                "round_id": "r1",
                "criteria_scores": {"innovation": 40, "execution": 40},
                "is_published": True,
            },
            headers=ADMIN_HEADERS,
        ).status_code
        == 201
    )
    assert (
        client.post(
            "/api/v1/scores",
            json={
                "team_id": "t4",
                "round_id": "r1",
                "criteria_scores": {"innovation": 0, "execution": 0},
                "is_published": True,
            },
            headers=ADMIN_HEADERS,
        ).status_code
        == 201
    )

    lb = client.get("/api/v1/leaderboard").json()["entries"]
    assert [(e["team_id"], e["rank"], e["total_score"]) for e in lb] == [
        ("t1", 1, 100.0),
        ("t2", 2, 80.0),
        ("t3", 2, 80.0),
        ("t4", 4, 0.0),
    ]


def test_tie_breaker_and_teams_without_scores(ctx):
    client, _ = ctx

    client.post(
        "/api/v1/scores",
        json={
            "team_id": "t1",
            "round_id": "r1",
            "criteria_scores": {"innovation": 35, "execution": 45},
            "is_published": True,
        },
        headers=ADMIN_HEADERS,
    )
    client.post(
        "/api/v1/scores",
        json={
            "team_id": "t2",
            "round_id": "r1",
            "criteria_scores": {"innovation": 45, "execution": 35},
            "is_published": True,
        },
        headers=ADMIN_HEADERS,
    )
    client.post(
        "/api/v1/scores",
        json={
            "team_id": "t3",
            "round_id": "r1",
            "criteria_scores": {"innovation": 0, "execution": 0},
            "is_published": True,
        },
        headers=ADMIN_HEADERS,
    )

    lb = client.get("/api/v1/leaderboard").json()["entries"]
    by_id = {e["team_id"]: e for e in lb}
    assert by_id["t2"]["rank"] == 1
    assert by_id["t1"]["rank"] == 2
    assert by_id["t3"]["rank"] == 3 and by_id["t3"]["has_scores"] is True
    assert (
        by_id["t4"]["rank"] == 3
        and by_id["t4"]["has_scores"] is False
        and by_id["t4"]["total_score"] == 0.0
    )


def test_restricted_visibility_hides_unpublished_and_unauthorized_data(ctx):
    client, repos = ctx

    client.post(
        "/api/v1/scores",
        json={
            "team_id": "t1",
            "round_id": "r1",
            "criteria_scores": {"innovation": 30, "execution": 30},
            "is_published": False,
        },
        headers=ADMIN_HEADERS,
    )
    client.post(
        "/api/v1/scores",
        json={
            "team_id": "t2",
            "round_id": "r2",
            "criteria_scores": {"innovation": 50, "execution": 50},
            "is_published": True,
        },
        headers=ADMIN_HEADERS,
    )

    assert (
        client.get(
            "/api/v1/leaderboard?include_unpublished=true", headers=USER_HEADERS
        ).status_code
        == 403
    )
    assert (
        client.get("/api/v1/leaderboard?round_id=r2", headers=USER_HEADERS).status_code
        == 403
    )
    assert (
        client.get(
            "/api/v1/scores?include_unpublished=true", headers=USER_HEADERS
        ).status_code
        == 403
    )

    public_lb = client.get("/api/v1/leaderboard").json()["entries"]
    assert all(e["total_score"] == 0.0 for e in public_lb)

    admin_lb = client.get(
        "/api/v1/leaderboard?include_unpublished=true", headers=ADMIN_HEADERS
    ).json()["entries"]
    totals = {e["team_id"]: e["total_score"] for e in admin_lb}
    assert totals["t2"] == 100.0
    assert totals["t1"] == 60.0

    repos.config.is_leaderboard_public = False
    assert client.get("/api/v1/leaderboard", headers=USER_HEADERS).status_code == 403
    assert client.get("/api/v1/leaderboard", headers=ADMIN_HEADERS).status_code == 200

"""
Pytest-django suite for the competition app (D4).

Uses the common response envelope:
- success: response.json()["data"]
- error: response.json()["error"]["code"], response.json()["error"]["details"]

Round is unmanaged (managed=False), so conftest.py creates its table in test DB.
"""

import uuid

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.competition.models import Round

pytestmark = pytest.mark.django_db


def get_body(response):
    return response.json()


def get_data(response):
    body = get_body(response)
    return body["data"]


def get_results(response):
    data = get_data(response)
    if isinstance(data, dict) and "results" in data:
        return data["results"]
    return data


def get_error(response):
    body = get_body(response)
    if isinstance(body, dict) and "error" in body:
        return body["error"]
    # Fallback for direct non-enveloped error responses.
    return {
        "code": None,
        "message": body.get("detail", ""),
        "details": body if isinstance(body, dict) else {},
    }


def create_user(email, password, role):
    User = get_user_model()
    return User.objects.create_user(email=email, password=password, role=role)


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def draft_round():
    return Round.objects.create(
        name="Draft Round",
        sequence=1,
        status=Round.Status.DRAFT,
        starts_at="2026-12-04T09:00:00Z",
        ends_at="2026-12-04T10:00:00Z",
    )


@pytest.fixture
def published_round():
    return Round.objects.create(
        name="Published Round",
        sequence=2,
        status=Round.Status.PUBLISHED,
        starts_at="2026-12-04T10:00:00Z",
        ends_at="2026-12-04T11:00:00Z",
        published_at="2026-11-20T10:00:00Z",
    )


@pytest.fixture
def admin_user():
    return create_user("admin@example.com", "password123", "ADMIN")


@pytest.fixture
def team_user():
    return create_user("team@example.com", "password123", "TEAM_USER")


ENDPOINTS = [
    ("get", "/api/v1/events/current"),
    ("get", "/api/v1/events/rounds"),
    ("post", "/api/v1/admin/rounds"),
    ("patch", f"/api/v1/admin/rounds/{uuid.uuid4()}"),
]


@pytest.mark.parametrize("method,path", ENDPOINTS)
def test_unauthenticated_gets_401(api_client, method, path):
    response = getattr(api_client, method)(path, {}, format="json")
    assert response.status_code == 401
    err = get_error(response)
    assert err["code"] == "UNAUTHORIZED"


def test_team_user_cannot_create_round(api_client, team_user):
    api_client.force_authenticate(team_user)
    response = api_client.post(
        "/api/v1/admin/rounds",
        {
            "name": "R1",
            "sequence": 1,
            "starts_at": "2026-12-04T09:00:00Z",
            "ends_at": "2026-12-04T10:00:00Z",
            "status": "DRAFT",
        },
        format="json",
    )
    assert response.status_code == 403
    err = get_error(response)
    assert err["code"] == "FORBIDDEN"


def test_team_user_cannot_patch_round(api_client, team_user, draft_round):
    api_client.force_authenticate(team_user)
    response = api_client.patch(
        f"/api/v1/admin/rounds/{draft_round.id}",
        {"name": "Renamed"},
        format="json",
    )
    assert response.status_code == 403
    err = get_error(response)
    assert err["code"] == "FORBIDDEN"


def test_team_user_sees_only_published_rounds(api_client, team_user, draft_round, published_round):
    api_client.force_authenticate(team_user)
    response = api_client.get("/api/v1/events/rounds")

    assert response.status_code == 200
    items = get_results(response)
    ids = {str(item["id"]) for item in items}
    assert str(published_round.id) in ids
    assert str(draft_round.id) not in ids
    assert all(item["status"] == "PUBLISHED" for item in items)


def test_admin_sees_all_rounds(api_client, admin_user, draft_round, published_round):
    api_client.force_authenticate(admin_user)
    response = api_client.get("/api/v1/events/rounds")

    assert response.status_code == 200
    items = get_results(response)
    ids = {str(item["id"]) for item in items}
    assert str(draft_round.id) in ids
    assert str(published_round.id) in ids
    sample = items[0]
    assert "description" in sample
    assert "created_at" in sample
    assert "updated_at" in sample
    assert "published_at" in sample


def test_admin_create_round(api_client, admin_user):
    api_client.force_authenticate(admin_user)
    response = api_client.post(
        "/api/v1/admin/rounds",
        {
            "name": "Server Round",
            "sequence": 1,
            "description": "created by admin",
            "starts_at": "2026-12-04T09:00:00Z",
            "ends_at": "2026-12-04T10:00:00Z",
            "status": "DRAFT",
        },
        format="json",
    )

    assert response.status_code == 201
    data = get_data(response)
    assert data["name"] == "Server Round"
    created = Round.objects.get(name="Server Round")
    assert created.sequence == 1
    assert created.status == Round.Status.DRAFT


def test_duplicate_name_case_insensitive_rejected(api_client, admin_user, draft_round):
    api_client.force_authenticate(admin_user)
    response = api_client.post(
        "/api/v1/admin/rounds",
        {
            "name": "draft round",
            "sequence": 99,
            "starts_at": "2026-12-04T11:00:00Z",
            "ends_at": "2026-12-04T12:00:00Z",
            "status": "DRAFT",
        },
        format="json",
    )

    assert response.status_code == 400
    err = get_error(response)
    assert err["code"] == "VALIDATION_ERROR"
    assert "name" in err["details"]


def test_duplicate_sequence_rejected(api_client, admin_user, draft_round):
    api_client.force_authenticate(admin_user)
    response = api_client.post(
        "/api/v1/admin/rounds",
        {
            "name": "Another",
            "sequence": draft_round.sequence,
            "starts_at": "2026-12-04T11:00:00Z",
            "ends_at": "2026-12-04T12:00:00Z",
            "status": "DRAFT",
        },
        format="json",
    )

    assert response.status_code == 400
    err = get_error(response)
    assert err["code"] == "VALIDATION_ERROR"
    assert "sequence" in err["details"]


def test_sequence_zero_rejected(api_client, admin_user):
    api_client.force_authenticate(admin_user)
    response = api_client.post(
        "/api/v1/admin/rounds",
        {
            "name": "Bad Sequence",
            "sequence": 0,
            "starts_at": "2026-12-04T11:00:00Z",
            "ends_at": "2026-12-04T12:00:00Z",
            "status": "DRAFT",
        },
        format="json",
    )

    assert response.status_code == 400
    err = get_error(response)
    assert err["code"] == "VALIDATION_ERROR"
    assert "sequence" in err["details"]


def test_end_before_start_rejected_on_create(api_client, admin_user):
    api_client.force_authenticate(admin_user)
    response = api_client.post(
        "/api/v1/admin/rounds",
        {
            "name": "Bad Dates",
            "sequence": 1,
            "starts_at": "2026-12-04T12:00:00Z",
            "ends_at": "2026-12-04T11:00:00Z",
            "status": "DRAFT",
        },
        format="json",
    )

    assert response.status_code == 400
    err = get_error(response)
    assert err["code"] == "VALIDATION_ERROR"
    assert "ends_at" in err["details"]


def test_end_before_start_rejected_on_partial_patch(api_client, admin_user, draft_round):
    api_client.force_authenticate(admin_user)
    response = api_client.patch(
        f"/api/v1/admin/rounds/{draft_round.id}",
        {"ends_at": "2026-12-04T08:00:00Z"},
        format="json",
    )

    assert response.status_code == 400
    err = get_error(response)
    assert err["code"] == "VALIDATION_ERROR"
    assert "ends_at" in err["details"]


def test_publish_via_patch_sets_published_at(api_client, admin_user, draft_round):
    assert draft_round.published_at is None
    api_client.force_authenticate(admin_user)
    response = api_client.patch(
        f"/api/v1/admin/rounds/{draft_round.id}",
        {"status": "PUBLISHED"},
        format="json",
    )

    assert response.status_code == 200
    data = get_data(response)
    assert data["status"] == "PUBLISHED"
    draft_round.refresh_from_db()
    assert draft_round.status == Round.Status.PUBLISHED
    assert draft_round.published_at is not None


def test_unpublish_published_to_draft_allowed(api_client, admin_user, published_round):
    api_client.force_authenticate(admin_user)
    response = api_client.patch(
        f"/api/v1/admin/rounds/{published_round.id}",
        {"status": "DRAFT"},
        format="json",
    )

    assert response.status_code == 200
    published_round.refresh_from_db()
    assert published_round.status == Round.Status.DRAFT


def test_current_competition_returns_404_until_events_table_approved(api_client, team_user):
    api_client.force_authenticate(team_user)
    response = api_client.get("/api/v1/events/current")

    assert response.status_code == 404
    err = get_error(response)
    # View returns a direct Response; renderer passes 4xx through. Accept either envelope or detail.
    if err["code"] is not None:
        assert err["code"] == "NOT_FOUND"
    detail = err.get("message") or err.get("details", {}).get("detail")
    assert detail == "Events endpoint is not available until the events table is approved."

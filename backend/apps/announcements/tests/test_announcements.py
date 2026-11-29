"""Announcement API tests (pytest + pytest-django) against D1's shared code."""
from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.announcements.models import Announcement


PASSWORD = "test-pass-123"


def make_user(email, role):
    """Create a user through D1's real users model (email + role)."""
    return get_user_model().objects.create_user(
        email=email, password=PASSWORD, role=role
    )


def client_as(user):
    client = APIClient()
    if user is not None:
        client.force_authenticate(user=user)
    return client


def assert_common_error(response, status_code, code):
    """Check the shared error envelope without pinning D1's exact wording."""
    assert response.status_code == status_code
    body = response.json()
    assert body["success"] is False
    error = body["error"]
    assert error["code"] == code
    assert isinstance(error["message"], str) and error["message"]
    assert isinstance(error["details"], dict)


def create_announcement(created_by, status, published_at=None, title="Title", body="Body"):
    return Announcement.objects.create(
        title=title,
        body=body,
        status=status,
        published_at=published_at,
        created_by=created_by,
    )


@pytest.fixture
def admin_user():
    return make_user("admin@example.com", "ADMIN")


@pytest.fixture
def team_user():
    return make_user("team@example.com", "TEAM_USER")


def test_admin_can_create_announcement(admin_user):
    response = client_as(admin_user).post(
        reverse("admin-announcement-list-create"),
        {
            "title": "Round 1 starts at 9 AM",
            "body": "Join the lobby.",
            "status": "PUBLISHED",
        },
        format="json",
    )

    assert response.status_code == 201
    body = response.json()
    assert body["success"] is True
    assert body["message"] == ""
    data = body["data"]
    assert data["title"] == "Round 1 starts at 9 AM"
    assert data["body"] == "Join the lobby."
    assert data["status"] == "PUBLISHED"
    assert str(data["created_by"]) == str(admin_user.pk)
    assert data["published_at"] is not None
    assert Announcement.objects.filter(id=data["id"], created_by=admin_user).exists()


def test_200_response_is_wrapped_exactly_once(admin_user):
    """D1's renderer must wrap the body once, not twice."""
    announcement = create_announcement(admin_user, Announcement.Status.DRAFT)

    response = client_as(admin_user).patch(
        reverse("admin-announcement-detail", args=[announcement.id]),
        {"status": "PUBLISHED"},
        format="json",
    )

    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["message"] == ""
    data = body["data"]
    assert isinstance(data, dict)
    assert "success" not in data
    assert "data" not in data
    assert data["id"] == str(announcement.id)
    assert data["status"] == "PUBLISHED"


def test_team_user_cannot_create_announcement(team_user):
    response = client_as(team_user).post(
        reverse("admin-announcement-list-create"),
        {"title": "Nope", "body": "Nope", "status": "PUBLISHED"},
        format="json",
    )

    assert_common_error(response, 403, "FORBIDDEN")
    assert not Announcement.objects.exists()


def test_team_user_cannot_patch_announcement(admin_user, team_user):
    announcement = create_announcement(admin_user, Announcement.Status.DRAFT)

    response = client_as(team_user).patch(
        reverse("admin-announcement-detail", args=[announcement.id]),
        {"status": "PUBLISHED"},
        format="json",
    )

    assert_common_error(response, 403, "FORBIDDEN")
    announcement.refresh_from_db()
    assert announcement.status == Announcement.Status.DRAFT


def test_anonymous_requests_get_401():
    list_url = reverse("announcement-list")
    create_url = reverse("admin-announcement-list-create")

    list_response = client_as(None).get(list_url)
    create_response = client_as(None).post(
        create_url, {"title": "Nope", "body": "Nope"}, format="json"
    )

    assert_common_error(list_response, 401, "UNAUTHORIZED")
    assert_common_error(create_response, 401, "UNAUTHORIZED")


def test_team_user_sees_only_published_announcements(admin_user, team_user):
    published = create_announcement(
        admin_user,
        Announcement.Status.PUBLISHED,
        published_at=timezone.now(),
        title="Published",
    )
    create_announcement(admin_user, Announcement.Status.DRAFT, title="Draft")

    response = client_as(team_user).get(reverse("announcement-list"))

    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["message"] == ""
    results = body["data"]["results"]
    assert [item["id"] for item in results] == [str(published.id)]


def test_blank_title_returns_400_in_common_format(admin_user):
    response = client_as(admin_user).post(
        reverse("admin-announcement-list-create"),
        {"title": "", "body": "Body", "status": "DRAFT"},
        format="json",
    )

    assert_common_error(response, 400, "VALIDATION_ERROR")
    assert "title" in response.json()["error"]["details"]


def test_admin_patch_publishes_and_sets_published_at(admin_user):
    announcement = create_announcement(admin_user, Announcement.Status.DRAFT)

    response = client_as(admin_user).patch(
        reverse("admin-announcement-detail", args=[announcement.id]),
        {"status": "PUBLISHED"},
        format="json",
    )

    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["data"]["published_at"] is not None
    announcement.refresh_from_db()
    assert announcement.status == Announcement.Status.PUBLISHED
    assert announcement.published_at is not None


def test_list_is_paginated_and_newest_first(admin_user, team_user):
    now = timezone.now()
    announcements = [
        create_announcement(
            admin_user,
            Announcement.Status.PUBLISHED,
            published_at=now - timedelta(minutes=index),
            title=f"Announcement {index}",
        )
        for index in range(21)
    ]
    client = client_as(team_user)
    url = reverse("announcement-list")

    first_body = client.get(url).json()
    first_page = first_body["data"]
    assert first_body["success"] is True
    assert first_page["count"] == 21
    assert len(first_page["results"]) == 20
    assert first_page["next"] is not None

    expected_ids = [str(item.id) for item in announcements[:20]]
    assert [item["id"] for item in first_page["results"]] == expected_ids

    second_page = client.get(url, {"page": 2}).json()["data"]
    assert len(second_page["results"]) == 1
    assert second_page["results"][0]["id"] == str(announcements[20].id)


def test_client_supplied_created_by_and_published_at_are_ignored(admin_user, team_user):
    client = client_as(admin_user)
    response = client.post(
        reverse("admin-announcement-list-create"),
        {
            "title": "Server wins",
            "body": "Client values must be ignored.",
            "status": "PUBLISHED",
            "created_by": str(team_user.pk),
            "published_at": "2000-01-01T00:00:00Z",
        },
        format="json",
    )

    assert response.status_code == 201
    data = response.json()["data"]
    assert str(data["created_by"]) == str(admin_user.pk)
    assert data["published_at"][:4] != "2000"

    announcement = Announcement.objects.get(id=data["id"])
    assert str(announcement.created_by_id) == str(admin_user.pk)
    original_published_at = announcement.published_at

    patch_response = client.patch(
        reverse("admin-announcement-detail", args=[announcement.id]),
        {"created_by": str(team_user.pk), "published_at": "1999-01-01T00:00:00Z"},
        format="json",
    )
    assert patch_response.status_code == 200
    assert patch_response.json()["data"]["created_by"] == admin_user.id
    announcement.refresh_from_db()
    assert str(announcement.created_by_id) == str(admin_user.pk)
    assert announcement.published_at == original_published_at


def test_missing_announcement_returns_404_in_common_format(admin_user):
    response = client_as(admin_user).patch(
        reverse("admin-announcement-detail", args=["00000000-0000-0000-0000-000000000000"]),
        {"status": "PUBLISHED"},
        format="json",
    )

    assert_common_error(response, 404, "NOT_FOUND")


def test_put_and_delete_are_not_allowed(admin_user):
    announcement = create_announcement(admin_user, Announcement.Status.DRAFT)
    client = client_as(admin_user)
    url = reverse("admin-announcement-detail", args=[announcement.id])

    put_response = client.put(url, {"title": "x"}, format="json")
    delete_response = client.delete(url)
    # The shared handler returns API_ERROR for 405 until the separate
    # METHOD_NOT_ALLOWED PR is merged; accept either so this test passes before
    # and after that PR. The envelope shape is what matters here.
    for response in (put_response, delete_response):
        assert response.status_code == 405
        body = response.json()
        assert body["success"] is False
        assert body["error"]["code"] in {"API_ERROR", "METHOD_NOT_ALLOWED"}


def test_admin_list_includes_drafts_and_published(admin_user):
    draft = create_announcement(
        admin_user, Announcement.Status.DRAFT, title="Draft announcement"
    )
    published = create_announcement(
        admin_user,
        Announcement.Status.PUBLISHED,
        published_at=timezone.now(),
        title="Published announcement",
    )

    response = client_as(admin_user).get(reverse("admin-announcement-list-create"))

    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert {item["id"] for item in body["data"]["results"]} == {
        str(draft.id),
        str(published.id),
    }


def test_admin_list_forbidden_for_team_and_anonymous(team_user):
    url = reverse("admin-announcement-list-create")

    assert_common_error(client_as(team_user).get(url), 403, "FORBIDDEN")
    assert_common_error(client_as(None).get(url), 401, "UNAUTHORIZED")


def test_admin_public_list_still_only_published(admin_user):
    published = create_announcement(
        admin_user,
        Announcement.Status.PUBLISHED,
        published_at=timezone.now(),
        title="Published",
    )
    create_announcement(admin_user, Announcement.Status.DRAFT, title="Draft")

    response = client_as(admin_user).get(reverse("announcement-list"))

    assert response.status_code == 200
    results = response.json()["data"]["results"]
    assert [item["id"] for item in results] == [str(published.id)]


def test_admin_list_is_paginated(admin_user):
    for index in range(21):
        create_announcement(
            admin_user, Announcement.Status.DRAFT, title=f"Draft {index}"
        )
    client = client_as(admin_user)
    url = reverse("admin-announcement-list-create")

    first_page = client.get(url).json()["data"]
    assert set(first_page) == {"count", "next", "previous", "results"}
    assert first_page["count"] == 21
    assert len(first_page["results"]) == 20
    assert first_page["next"] is not None
    assert first_page["previous"] is None

    second_page = client.get(url, {"page": 2}).json()["data"]
    assert len(second_page["results"]) == 1

"""Announcement tests for canonical authorship and audience filtering."""

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.announcements.models import Announcement
from apps.users.admin_models import Admin
from apps.users.models import User
from tests.factories import make_admin, make_event, make_team, make_user

pytestmark = pytest.mark.django_db


def data(response):
    return response.json()["data"]


def error(response):
    return response.json()["error"]


def as_user(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def announcement_payload(**overrides):
    payload = {
        "title": "Round starts soon",
        "body": "Please join the lobby.",
        "status": "PUBLISHED",
        "audience": "ALL",
    }
    payload.update(overrides)
    return payload


def make_announcement(**overrides):
    now = timezone.now()
    defaults = {
        "title": "Announcement",
        "body": "Body",
        "status": Announcement.Status.PUBLISHED,
        "published_at": now,
        "audience": Announcement.Audience.ALL,
    }
    defaults.update(overrides)
    return Announcement.objects.create(**defaults)


def test_published_feed_hides_drafts_and_other_event_announcements():
    event = make_event()
    other_event = make_event()
    leader = make_user()
    make_team(event, leader=leader)
    make_announcement(title="For everyone")
    make_announcement(
        title="For this event", audience="EVENT", event=event
    )
    make_announcement(
        title="For another event", audience="EVENT", event=other_event
    )
    make_announcement(title="Draft", status="DRAFT")

    response = as_user(leader).get("/api/v1/announcements")

    assert response.status_code == 200
    titles = {item["title"] for item in data(response)["results"]}
    assert titles == {"For everyone", "For this event"}


def test_admin_create_sets_admin_authorship_and_publish_time():
    admin = make_admin()

    response = as_user(admin).post(
        "/api/v1/admin/announcements", announcement_payload(), format="json"
    )

    assert response.status_code == 201
    announcement = Announcement.objects.get(pk=data(response)["id"])
    assert announcement.author_admin_id == admin.pk
    assert announcement.author_user_id is None
    assert announcement.created_by_id == admin.pk
    assert announcement.published_at is not None


def test_volunteer_create_sets_user_authorship():
    volunteer = make_user(role=User.Role.VOLUNTEER)

    response = as_user(volunteer).post(
        "/api/v1/volunteer/announcements", announcement_payload(), format="json"
    )

    assert response.status_code == 201
    announcement = Announcement.objects.get(pk=data(response)["id"])
    assert announcement.author_user_id == volunteer.pk
    assert announcement.author_admin_id is None
    assert isinstance(volunteer, User)


def test_participant_cannot_create_announcement():
    response = as_user(make_user()).post(
        "/api/v1/volunteer/announcements", announcement_payload(), format="json"
    )

    assert response.status_code == 403


def test_admin_can_patch_announcement():
    admin = make_admin()
    announcement = make_announcement(title="Old title", status="DRAFT", published_at=None)

    response = as_user(admin).patch(
        f"/api/v1/admin/announcements/{announcement.pk}",
        {"title": "New title", "status": "PUBLISHED"},
        format="json",
    )

    assert response.status_code == 200
    announcement.refresh_from_db()
    assert announcement.title == "New title"
    assert announcement.published_at is not None
    assert isinstance(admin, Admin)


def test_participant_cannot_patch_announcement():
    announcement = make_announcement()

    response = as_user(make_user()).patch(
        f"/api/v1/admin/announcements/{announcement.pk}",
        {"title": "Hacked"},
        format="json",
    )

    assert response.status_code == 403
    assert error(response)["code"] == "FORBIDDEN"


def test_admin_announcement_list_filters_search_and_pagination_counts():
    admin = make_admin()
    event_debate = make_event(title="Parliamentary Debate")
    event_quiz = make_event(title="Tech Quiz")

    # 22 matching published ALL announcements + extra non-matching records
    for idx in range(22):
        make_announcement(
            title=f"Global Brief {idx:02d}",
            body="General platform schedule update",
            status=Announcement.Status.PUBLISHED,
            audience=Announcement.Audience.ALL,
        )
    make_announcement(
        title="Debate Draft Notice",
        body="Secret prep room details",
        status=Announcement.Status.DRAFT,
        audience=Announcement.Audience.EVENT,
        event=event_debate,
    )
    make_announcement(
        title="Quiz Stage Alert",
        body="Bring laptops to Hall B",
        status=Announcement.Status.PUBLISHED,
        audience=Announcement.Audience.EVENT,
        event=event_quiz,
    )

    client = as_user(admin)

    # Status filter
    drafts = client.get("/api/v1/admin/announcements", {"status": "DRAFT"})
    assert drafts.status_code == 200
    assert data(drafts)["count"] == 1
    assert data(drafts)["results"][0]["title"] == "Debate Draft Notice"

    # Audience filter
    event_only = client.get("/api/v1/admin/announcements", {"audience": "EVENT"})
    assert event_only.status_code == 200
    assert data(event_only)["count"] == 2
    assert {item["title"] for item in data(event_only)["results"]} == {
        "Debate Draft Notice",
        "Quiz Stage Alert",
    }

    # Search by title, body, and event title + whitespace-only search
    by_body = client.get("/api/v1/admin/announcements", {"search": "Hall B"})
    assert by_body.status_code == 200
    assert data(by_body)["count"] == 1
    assert data(by_body)["results"][0]["title"] == "Quiz Stage Alert"

    by_event = client.get("/api/v1/admin/announcements", {"search": "Parliamentary"})
    assert by_event.status_code == 200
    assert data(by_event)["count"] == 1
    assert data(by_event)["results"][0]["title"] == "Debate Draft Notice"

    blank_search = client.get("/api/v1/admin/announcements", {"search": "   "})
    assert blank_search.status_code == 200
    assert data(blank_search)["count"] == 24

    # Combined filters + pagination counts before pagination
    page_1 = client.get(
        "/api/v1/admin/announcements",
        {"status": "PUBLISHED", "audience": "ALL", "search": "Global Brief", "page": 1},
    )
    assert page_1.status_code == 200
    assert data(page_1)["count"] == 22
    assert len(data(page_1)["results"]) == 20
    assert data(page_1)["next"] is not None

    page_2 = client.get(
        "/api/v1/admin/announcements",
        {"status": "PUBLISHED", "audience": "ALL", "search": "Global Brief", "page": 2},
    )
    assert page_2.status_code == 200
    assert data(page_2)["count"] == 22
    assert len(data(page_2)["results"]) == 2
    assert data(page_2)["next"] is None


def test_admin_announcement_list_rejects_invalid_filter_values():
    admin = make_admin()
    client = as_user(admin)

    bad_status = client.get("/api/v1/admin/announcements", {"status": "ARCHIVED"})
    assert bad_status.status_code == 400

    bad_audience = client.get("/api/v1/admin/announcements", {"audience": "VOLUNTEERS"})
    assert bad_audience.status_code == 400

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

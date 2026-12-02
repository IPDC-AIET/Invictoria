"""Competition endpoint tests for canonical events and server-published rounds."""

from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.competition.models import Round
from apps.payments.models import MemberPayment, PaymentConfig
from apps.teams.models import Team
from tests.factories import (
    make_admin,
    make_event,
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


def test_current_event_includes_only_published_rounds_for_eligible_participants():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    team = make_team(
        event, leader=leader, approval_status=Team.ApprovalStatus.APPROVED
    )
    make_payment(
        event,
        team,
        leader,
        status=MemberPayment.Status.VERIFIED,
        payment_type=PaymentConfig.PaymentType.SOLO,
    )
    published = make_round(event, name="Published Round", sequence=1)
    make_round(event, name="Draft Round", sequence=2, status=Round.Status.DRAFT)

    response = as_user(leader).get("/api/v1/events/current")

    assert response.status_code == 200
    assert data(response)["id"] == str(event.pk)
    names = [item["name"] for item in data(response)["rounds"]]
    assert names == [published.name]


def test_current_event_denies_participants_without_an_eligible_team():
    event = make_event()
    make_round(event, name="Published Round")

    response = as_user(make_user()).get("/api/v1/events/current")

    assert response.status_code == 403


def test_round_list_filters_drafts_for_non_admins():
    event = make_event()
    make_round(event, name="Published Round")
    make_round(event, name="Draft Round", sequence=2, status=Round.Status.DRAFT)

    participant = as_user(make_user()).get(f"/api/v1/events/rounds?event_id={event.pk}")
    admin = as_user(make_admin()).get(f"/api/v1/events/rounds?event_id={event.pk}")

    assert participant.status_code == 200
    assert [item["name"] for item in data(participant)] == ["Published Round"]
    assert len(data(admin)) == 2


def test_round_list_is_public_and_filters_drafts_for_anonymous_users():
    event = make_event()
    make_round(event, name="Published Round")
    make_round(event, name="Draft Round", sequence=2, status=Round.Status.DRAFT)

    response = APIClient().get(f"/api/v1/events/rounds?event_id={event.pk}")

    assert response.status_code == 200
    assert [item["name"] for item in data(response)] == ["Published Round"]


def test_admin_can_create_a_published_round():
    event = make_event()
    now = timezone.now()
    payload = {
        "event_id": str(event.pk),
        "name": "Semifinal",
        "sequence": 3,
        "description": "Third round",
        "starts_at": (now - timedelta(minutes=2)).isoformat(),
        "ends_at": (now + timedelta(hours=1)).isoformat(),
        "status": "PUBLISHED",
        "is_scoring_open": True,
    }

    response = as_user(make_admin()).post(
        "/api/v1/admin/rounds", payload, format="json"
    )

    assert response.status_code == 201
    assert data(response)["name"] == "Semifinal"
    assert data(response)["published_at"] is not None
    assert Round.objects.filter(pk=data(response)["id"]).exists()


def test_round_creation_rejects_invalid_time_window():
    event = make_event()
    now = timezone.now()
    payload = {
        "event_id": str(event.pk),
        "name": "Bad Round",
        "sequence": 1,
        "starts_at": (now + timedelta(hours=2)).isoformat(),
        "ends_at": (now + timedelta(hours=1)).isoformat(),
        "status": "PUBLISHED",
    }

    response = as_user(make_admin()).post(
        "/api/v1/admin/rounds", payload, format="json"
    )

    assert response.status_code == 400
    assert "ends_at" in error(response)["details"]


def test_round_details_lock_after_scheduled_start():
    from apps.competition.serializers import RoundWriteSerializer

    event = make_event()
    round_obj = make_round(
        event,
        name="Live Round",
        starts_at=timezone.now() - timedelta(minutes=5),
        ends_at=timezone.now() + timedelta(hours=2),
        status="PUBLISHED",
    )

    # Endpoint permission boundary rejects non-administrator actors with 403.
    response = as_user(make_user()).patch(
        f"/api/v1/admin/rounds/{round_obj.pk}",
        {"name": "Renamed Round"},
        format="json",
    )
    assert response.status_code == 403

    # Serializer-level lock prevents detail changes after start without an
    # administrator request context, while still allowing scoring to open.
    locked_serializer = RoundWriteSerializer(
        round_obj, data={"name": "Renamed Round"}, partial=True
    )
    assert not locked_serializer.is_valid()
    assert "locked" in str(locked_serializer.errors)

    scoring_serializer = RoundWriteSerializer(
        round_obj, data={"is_scoring_open": True}, partial=True
    )
    assert scoring_serializer.is_valid(), scoring_serializer.errors


def test_admin_role_can_edit_before_start_but_is_locked_after_start():
    event = make_event()
    admin_client = as_user(make_admin(role="ADMIN"))

    upcoming = make_round(
        event,
        name="Upcoming Round",
        sequence=1,
        starts_at=timezone.now() + timedelta(hours=1),
        ends_at=timezone.now() + timedelta(hours=2),
        status="PUBLISHED",
    )
    before_start = admin_client.patch(
        f"/api/v1/admin/rounds/{upcoming.pk}",
        {"name": "Renamed Upcoming Round"},
        format="json",
    )
    assert before_start.status_code == 200
    upcoming.refresh_from_db()
    assert upcoming.name == "Renamed Upcoming Round"

    started = make_round(
        event,
        name="Started Round",
        sequence=2,
        starts_at=timezone.now() - timedelta(minutes=5),
        ends_at=timezone.now() + timedelta(hours=2),
        status="PUBLISHED",
    )
    after_start = admin_client.patch(
        f"/api/v1/admin/rounds/{started.pk}",
        {"name": "Renamed Started Round"},
        format="json",
    )
    assert after_start.status_code == 400
    assert "locked" in str(error(after_start)).lower()
    started.refresh_from_db()
    assert started.name == "Started Round"


def test_super_admin_can_edit_after_start():
    event = make_event()
    round_obj = make_round(
        event,
        starts_at=timezone.now() - timedelta(minutes=5),
        sequence=2,
    )

    response = as_user(make_admin(role="SUPER_ADMIN")).patch(
        f"/api/v1/admin/rounds/{round_obj.pk}",
        {"name": "Renamed Round"},
        format="json",
    )

    assert response.status_code == 200
    round_obj.refresh_from_db()
    assert round_obj.name == "Renamed Round"


def test_participant_cannot_create_rounds():
    response = as_user(make_user()).post(
        "/api/v1/admin/rounds",
        {"name": "Nope", "sequence": 1},
        format="json",
    )

    assert response.status_code == 403

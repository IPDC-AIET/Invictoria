"""Admin dashboard summary/activity endpoint tests."""

import pytest
from rest_framework.test import APIClient

from apps.common.services import record_audit
from tests.factories import (
    make_admin,
    make_event,
    make_payment,
    make_payment_configs,
    make_team,
    make_user,
)

pytestmark = pytest.mark.django_db


def as_user(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def data(response):
    return response.json()["data"]


def test_admin_dashboard_summary_returns_live_counts():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    team = make_team(event, leader=leader)
    payment = make_payment(event, team, leader)
    payment.status = "SUBMITTED"
    payment.submitted_at = event.starts_at
    payment.save(update_fields=["status", "submitted_at", "updated_at"])

    admin = make_admin()
    res = as_user(admin).get("/api/v1/admin/dashboard/summary")

    assert res.status_code == 200
    payload = data(res)["stats"]
    assert payload["payments_to_review"] == 1
    assert payload["teams_awaiting_approval"] == 1
    assert payload["confirmed_revenue_paise"] == 0
    assert payload["published_events"] == 1


def test_admin_dashboard_activity_returns_audit_items():
    admin = make_admin()
    user = make_user()
    record_audit(admin, "PAYMENT_VERIFIED", target_user=user, changes={"status": "VERIFIED"})

    res = as_user(admin).get("/api/v1/admin/dashboard/activity?limit=5")

    assert res.status_code == 200
    items = data(res)["results"]
    assert len(items) >= 1
    assert items[0]["action"] == "PAYMENT_VERIFIED"
    assert items[0]["title"]


def test_admin_dashboard_requires_admin():
    user = make_user()
    res = as_user(user).get("/api/v1/admin/dashboard/summary")
    assert res.status_code == 403

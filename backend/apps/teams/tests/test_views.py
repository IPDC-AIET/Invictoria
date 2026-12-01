"""Team endpoint tests against the canonical leader/member_2 schema."""

import pytest
from rest_framework.test import APIClient

from apps.payments.models import MemberPayment, PaymentConfig
from apps.teams.models import Team, TeamJoinRequest
from apps.users.models import User
from tests.factories import make_admin, make_event, make_payment_configs, make_user

pytestmark = pytest.mark.django_db


def data(response):
    return response.json()["data"]


def error(response):
    return response.json()["error"]


def as_user(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def registration_payload(event, **overrides):
    payload = {
        "event_id": str(event.pk),
        "name": "Logic Warriors",
        "institution": "AIET",
        "team_size": 1,
    }
    payload.update(overrides)
    return payload


def test_solo_registration_creates_team_and_solo_payment_obligation():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()

    response = as_user(leader).post(
        "/api/v1/teams", registration_payload(event), format="json"
    )

    assert response.status_code == 201
    assert data(response)["team_size"] == 1
    assert data(response)["leader"]["id"] == str(leader.pk)
    team = Team.objects.get(pk=data(response)["id"])
    assert team.leader_id == leader.pk
    assert team.member_2_id is None
    payment = MemberPayment.objects.get(team=team, user=leader)
    assert payment.payment_type == PaymentConfig.PaymentType.SOLO
    assert payment.status == MemberPayment.Status.NOT_SUBMITTED


def test_pair_registration_links_second_member_and_creates_pair_rows():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    member = make_user()

    response = as_user(leader).post(
        "/api/v1/teams",
        registration_payload(
            event, team_size=2, member_email=member.email.upper()
        ),
        format="json",
    )

    assert response.status_code == 201
    team = Team.objects.get(pk=data(response)["id"])
    assert team.member_2_id == member.pk
    assert team.team_size == 2
    rows = MemberPayment.objects.filter(team=team)
    assert rows.count() == 2
    assert {row.payment_type for row in rows} == {
        PaymentConfig.PaymentType.PAIR_TOTAL,
        PaymentConfig.PaymentType.JOINER,
    }
    assert all(row.proof_amount_paise == 10000 for row in rows)


def test_base_user_can_register_a_team_and_becomes_participant():
    event = make_event()
    make_payment_configs(event)
    leader = make_user(role=User.Role.USER)

    response = as_user(leader).post(
        "/api/v1/teams", registration_payload(event), format="json"
    )

    assert response.status_code == 201
    leader.refresh_from_db()
    assert leader.role == User.Role.PARTICIPANT


def test_volunteer_cannot_register_or_join_a_team():
    event = make_event()
    make_payment_configs(event)
    volunteer = make_user(role=User.Role.VOLUNTEER)

    register = as_user(volunteer).post(
        "/api/v1/teams", registration_payload(event), format="json"
    )
    assert register.status_code == 403

    leader = make_user()
    created = as_user(leader).post(
        "/api/v1/teams", registration_payload(event), format="json"
    )
    join = as_user(volunteer).post(
        f"/api/v1/teams/{data(created)['id']}/join-requests", {}, format="json"
    )
    assert join.status_code == 403


def test_pair_registration_requires_second_member_email():
    event = make_event()
    make_payment_configs(event)

    response = as_user(make_user()).post(
        "/api/v1/teams", registration_payload(event, team_size=2), format="json"
    )

    assert response.status_code == 400
    assert "member_email" in error(response)["details"]


def test_duplicate_team_name_is_case_insensitive_within_event():
    event = make_event()
    make_payment_configs(event)
    make_user()
    first = as_user(make_user())
    assert (
        first.post(
            "/api/v1/teams", registration_payload(event, name="Logic Warriors"), format="json"
        ).status_code
        == 201
    )

    second = as_user(make_user())
    response = second.post(
        "/api/v1/teams", registration_payload(event, name="  logic   warriors  "), format="json"
    )

    assert response.status_code == 409
    assert error(response)["code"] == "CONFLICT"


def test_get_my_team_returns_team_for_member():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    created = as_user(leader).post(
        "/api/v1/teams", registration_payload(event), format="json"
    )

    response = as_user(leader).get("/api/v1/teams/me")

    assert response.status_code == 200
    assert data(response)["id"] == data(created)["id"]


def test_join_request_acceptance_fills_solo_team_and_creates_joiner_payment():
    event = make_event()
    configs = make_payment_configs(event)
    leader = make_user()
    requester = make_user()
    created = as_user(leader).post(
        "/api/v1/teams", registration_payload(event), format="json"
    )
    team_id = data(created)["id"]

    create = as_user(requester).post(
        f"/api/v1/teams/{team_id}/join-requests", {}, format="json"
    )
    assert create.status_code == 201
    join_request = TeamJoinRequest.objects.get(pk=data(create)["id"])
    assert join_request.status == TeamJoinRequest.Status.PENDING

    review = as_user(make_admin()).patch(
        f"/api/v1/admin/team-join-requests/{join_request.pk}/review",
        {"status": "ACCEPTED"},
        format="json",
    )
    assert review.status_code == 200
    team = Team.objects.get(pk=team_id)
    team.refresh_from_db()
    assert team.member_2_id == requester.pk
    assert team.team_size == 2
    assert MemberPayment.objects.filter(
        team=team,
        user=requester,
        payment_type=PaymentConfig.PaymentType.JOINER,
    ).exists()
    assert (
        MemberPayment.objects.get(team=team, user=leader).payment_type
        == PaymentConfig.PaymentType.PAIR_TOTAL
    )
    assert configs["JOINER"].payment_type == PaymentConfig.PaymentType.JOINER


def test_admin_can_approve_team_and_assign_volunteer():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    volunteer = make_user(role=User.Role.VOLUNTEER)
    admin = make_admin()
    created = as_user(leader).post(
        "/api/v1/teams", registration_payload(event), format="json"
    )
    team_id = data(created)["id"]

    approved = as_user(admin).patch(
        f"/api/v1/admin/teams/{team_id}/status",
        {"status": "APPROVED"},
        format="json",
    )
    assert approved.status_code == 200
    assert data(approved)["approval_status"] == "APPROVED"

    assigned = as_user(admin).patch(
        f"/api/v1/admin/teams/{team_id}/assign-volunteer",
        {"volunteer_id": str(volunteer.pk)},
        format="json",
    )
    assert assigned.status_code == 200
    assert data(assigned)["assigned_volunteer"]["id"] == str(volunteer.pk)


def test_participant_cannot_assign_volunteer():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    created = as_user(leader).post(
        "/api/v1/teams", registration_payload(event), format="json"
    )

    response = as_user(leader).patch(
        f"/api/v1/admin/teams/{data(created)['id']}/assign-volunteer",
        {"volunteer_id": str(make_user(role=User.Role.VOLUNTEER).pk)},
        format="json",
    )

    assert response.status_code == 403


def test_join_request_by_name_leader_accept_and_my_requests():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    requester = make_user()
    created = as_user(leader).post(
        "/api/v1/teams", registration_payload(event, name="Alpha Squad"), format="json"
    )
    assert created.status_code == 201

    missing = as_user(requester).post(
        "/api/v1/teams/join-requests",
        {"team_name": "Unknown Squad", "event_id": str(event.pk)},
        format="json",
    )
    assert missing.status_code == 404

    join_res = as_user(requester).post(
        "/api/v1/teams/join-requests",
        {"team_name": "  alpha   squad  ", "event_id": str(event.pk)},
        format="json",
    )
    assert join_res.status_code == 201
    assert data(join_res)["team_name"] == "Alpha Squad"
    assert data(join_res)["status"] == "PENDING"

    mine = as_user(requester).get("/api/v1/teams/join-requests/mine")
    assert mine.status_code == 200
    assert len(data(mine)) == 1
    assert data(mine)[0]["id"] == data(join_res)["id"]

    accept = as_user(leader).patch(
        f"/api/v1/admin/team-join-requests/{data(join_res)['id']}/review",
        {"status": "ACCEPTED"},
        format="json",
    )
    assert accept.status_code == 200
    assert data(accept)["status"] == "ACCEPTED"

    requester_team = as_user(requester).get("/api/v1/teams/me")
    assert requester_team.status_code == 200
    assert data(requester_team)["id"] == data(created)["id"]
    assert data(requester_team)["team_size"] == 2

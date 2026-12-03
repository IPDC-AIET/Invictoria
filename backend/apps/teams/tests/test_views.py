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
        f"/api/v1/teams/join-requests/{data(join_res)['id']}/review",
        {"status": "ACCEPTED"},
        format="json",
    )
    assert accept.status_code == 200
    assert data(accept)["status"] == "ACCEPTED"

    requester_team = as_user(requester).get("/api/v1/teams/me")
    assert requester_team.status_code == 200
    assert data(requester_team)["id"] == data(created)["id"]
    assert data(requester_team)["team_size"] == 2


def test_admin_join_request_review_rejects_non_super_admin_and_unauthenticated():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    requester = make_user()
    other_participant = make_user(role=User.Role.PARTICIPANT)
    base_user = make_user(role=User.Role.USER)
    assigned_volunteer = make_user(role=User.Role.VOLUNTEER)
    super_admin = make_admin()
    inactive_super_admin = make_admin(is_active=False)

    created = as_user(leader).post(
        "/api/v1/teams", registration_payload(event, name="Gatekeepers"), format="json"
    )
    team = Team.objects.get(pk=data(created)["id"])
    team.assigned_volunteer = assigned_volunteer
    team.save(update_fields=["assigned_volunteer"])

    join_res = as_user(requester).post(
        f"/api/v1/teams/{team.pk}/join-requests", {}, format="json"
    )
    assert join_res.status_code == 201
    jr_id = data(join_res)["id"]
    admin_url = f"/api/v1/admin/team-join-requests/{jr_id}/review"

    # Unauthenticated -> 401
    assert APIClient().patch(admin_url, {"status": "ACCEPTED"}, format="json").status_code == 401

    # USER / PARTICIPANT / VOLUNTEER (even assigned) / team leader -> 403
    for actor in (base_user, other_participant, requester, assigned_volunteer, leader):
        res = as_user(actor).patch(admin_url, {"status": "ACCEPTED"}, format="json")
        assert res.status_code == 403, f"Expected 403 for {actor.role} ({actor.email})"

    # Inactive SUPER_ADMIN -> 403
    assert (
        as_user(inactive_super_admin)
        .patch(admin_url, {"status": "ACCEPTED"}, format="json")
        .status_code
        == 403
    )

    # Non-leader cannot use leader review endpoint -> 403
    leader_url = f"/api/v1/teams/join-requests/{jr_id}/review"
    for actor in (base_user, other_participant, requester, assigned_volunteer):
        assert (
            as_user(actor)
            .patch(leader_url, {"status": "ACCEPTED"}, format="json")
            .status_code
            == 403
        )

    # Active SUPER_ADMIN -> 200
    ok = as_user(super_admin).patch(admin_url, {"status": "ACCEPTED"}, format="json")
    assert ok.status_code == 200
    assert data(ok)["status"] == "ACCEPTED"


def test_volunteer_join_request_review_is_scoped_to_assigned_teams():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    requester = make_user()
    assigned_volunteer = make_user(role=User.Role.VOLUNTEER)
    other_volunteer = make_user(role=User.Role.VOLUNTEER)

    created = as_user(leader).post(
        "/api/v1/teams", registration_payload(event, name="Volunteer Scope"), format="json"
    )
    team = Team.objects.get(pk=data(created)["id"])
    team.assigned_volunteer = assigned_volunteer
    team.save(update_fields=["assigned_volunteer"])

    join_res = as_user(requester).post(
        f"/api/v1/teams/{team.pk}/join-requests", {}, format="json"
    )
    jr_id = data(join_res)["id"]
    vol_url = f"/api/v1/volunteer/team-join-requests/{jr_id}/review"

    assert APIClient().patch(vol_url, {"status": "ACCEPTED"}, format="json").status_code == 401
    assert as_user(leader).patch(vol_url, {"status": "ACCEPTED"}, format="json").status_code == 403
    assert (
        as_user(other_volunteer)
        .patch(vol_url, {"status": "ACCEPTED"}, format="json")
        .status_code
        == 403
    )

    # Existing volunteer endpoints remain intact
    assert as_user(assigned_volunteer).get("/api/v1/volunteer/dashboard").status_code == 200
    assert as_user(assigned_volunteer).get(f"/api/v1/volunteer/teams/{team.pk}").status_code == 200

    reviewed = as_user(assigned_volunteer).patch(
        vol_url, {"status": "ACCEPTED"}, format="json"
    )
    assert reviewed.status_code == 200
    assert data(reviewed)["status"] == "ACCEPTED"


def test_pair_registration_auto_provisions_unregistered_teammate():
    event = make_event()
    make_payment_configs(event)
    leader = make_user(department="CSE")

    response = as_user(leader).post(
        "/api/v1/teams",
        registration_payload(
            event,
            name="Pistons",
            team_size=2,
            member_email="partner.new@example.com",
            member_usn="4al23cs114",
            member_name="Partner One",
        ),
        format="json",
    )

    assert response.status_code == 201
    team = Team.objects.get(pk=data(response)["id"])
    partner = User.objects.get(email="partner.new@example.com")
    assert team.member_2_id == partner.pk
    assert partner.usn == "4AL23CS114"
    assert partner.full_name == "Partner One"
    assert partner.role == User.Role.PARTICIPANT
    rows = MemberPayment.objects.filter(team=team)
    assert rows.count() == 2
    assert all(row.proof_owner_id == leader.pk for row in rows)
    assert all(row.proof_amount_paise == 10000 for row in rows)


def test_pair_registration_rejects_usn_belonging_to_different_registered_user():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    existing_other = make_user(email="existing.other@example.com", usn="4AL23CS114")

    response = as_user(leader).post(
        "/api/v1/teams",
        registration_payload(
            event,
            name="Mismatch Squad",
            team_size=2,
            member_email="different.email@example.com",
            member_usn=existing_other.usn,
        ),
        format="json",
    )

    assert response.status_code == 400
    assert "member_email" in error(response)["details"]


def test_admin_can_patch_team_details_status_and_volunteer():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    volunteer = make_user(role=User.Role.VOLUNTEER)
    admin = make_admin()
    created = as_user(leader).post(
        "/api/v1/teams", registration_payload(event, name="Original Name"), format="json"
    )
    team_id = data(created)["id"]

    updated = as_user(admin).patch(
        f"/api/v1/admin/teams/{team_id}",
        {
            "name": "Updated Name",
            "institution": "New Institute",
            "approval_status": "APPROVED",
            "assigned_volunteer_id": str(volunteer.pk),
        },
        format="json",
    )
    assert updated.status_code == 200
    body = data(updated)
    assert body["name"] == "Updated Name"
    assert body["institution"] == "New Institute"
    assert body["approval_status"] == "APPROVED"
    assert body["assigned_volunteer"]["id"] == str(volunteer.pk)

    unassigned = as_user(admin).patch(
        f"/api/v1/admin/teams/{team_id}",
        {"assigned_volunteer_id": None},
        format="json",
    )
    assert unassigned.status_code == 200
    assert data(unassigned)["assigned_volunteer"] is None


def test_admin_can_approve_team_when_volunteer_already_assigned():
    from apps.common.models import AuditLog

    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    volunteer = make_user(role=User.Role.VOLUNTEER)
    admin = make_admin()
    created = as_user(leader).post(
        "/api/v1/teams", registration_payload(event, name="Pistons"), format="json"
    )
    team_id = data(created)["id"]

    as_user(admin).patch(
        f"/api/v1/admin/teams/{team_id}",
        {"assigned_volunteer_id": str(volunteer.pk)},
        format="json",
    )
    audit_count_before = AuditLog.objects.filter(
        target_team_id=team_id, action="VOLUNTEER_ASSIGNED"
    ).count()

    approved = as_user(admin).patch(
        f"/api/v1/admin/teams/{team_id}",
        {
            "name": "Pistons",
            "institution": "AIET",
            "approval_status": "APPROVED",
            "assigned_volunteer_id": str(volunteer.pk),
        },
        format="json",
    )
    assert approved.status_code == 200
    assert data(approved)["approval_status"] == "APPROVED"
    assert (
        AuditLog.objects.filter(
            target_team_id=team_id, action="VOLUNTEER_ASSIGNED"
        ).count()
        == audit_count_before
    )


def test_lock_for_update_restricts_postgres_lock_to_root_table(monkeypatch):
    from django.db import connection
    from django.db.backends.postgresql.base import DatabaseWrapper

    from apps.common.db_context import lock_for_update

    pg_wrapper = DatabaseWrapper(
        {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": "x",
            "USER": "x",
            "PASSWORD": "x",
            "HOST": "x",
            "PORT": "5432",
            "OPTIONS": {},
            "TIME_ZONE": "UTC",
            "CONN_HEALTH_CHECKS": False,
            "CONN_MAX_AGE": 0,
            "AUTOCOMMIT": True,
            "ATOMIC_REQUESTS": False,
        }
    )
    pg_wrapper.get_autocommit = lambda: False

    monkeypatch.setattr(connection.features, "has_select_for_update_of", True)
    qs = lock_for_update(
        Team.objects.select_related("event", "leader", "member_2", "assigned_volunteer")
    ).filter(pk="00000000-0000-0000-0000-000000000000")
    sql = qs.query.get_compiler(connection=pg_wrapper).as_sql()[0]

    assert "LEFT OUTER JOIN" in sql
    assert sql.endswith('FOR UPDATE OF "teams"')


def test_accepting_join_request_rejects_competing_requests_for_team_and_requester():
    event = make_event()
    make_payment_configs(event)
    leader_a = make_user()
    leader_b = make_user()
    requester = make_user()
    other_requester = make_user()

    team_a = data(
        as_user(leader_a).post(
            "/api/v1/teams", registration_payload(event, name="Team Alpha"), format="json"
        )
    )
    team_b = data(
        as_user(leader_b).post(
            "/api/v1/teams", registration_payload(event, name="Team Beta"), format="json"
        )
    )

    jr_a = data(
        as_user(requester).post(
            f"/api/v1/teams/{team_a['id']}/join-requests", {}, format="json"
        )
    )
    jr_b = data(
        as_user(requester).post(
            f"/api/v1/teams/{team_b['id']}/join-requests", {}, format="json"
        )
    )
    jr_other = data(
        as_user(other_requester).post(
            f"/api/v1/teams/{team_a['id']}/join-requests", {}, format="json"
        )
    )

    accepted = as_user(leader_a).patch(
        f"/api/v1/teams/join-requests/{jr_a['id']}/review",
        {"status": "ACCEPTED"},
        format="json",
    )
    assert accepted.status_code == 200
    assert data(accepted)["status"] == "ACCEPTED"

    assert (
        TeamJoinRequest.objects.get(pk=jr_b["id"]).status
        == TeamJoinRequest.Status.REJECTED
    )
    assert (
        TeamJoinRequest.objects.get(pk=jr_other["id"]).status
        == TeamJoinRequest.Status.REJECTED
    )


def test_accepting_join_request_returns_409_when_registration_closed():
    from datetime import timedelta
    from django.utils import timezone

    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    requester = make_user()
    created = as_user(leader).post(
        "/api/v1/teams", registration_payload(event, name="Late Squad"), format="json"
    )
    jr = as_user(requester).post(
        f"/api/v1/teams/{data(created)['id']}/join-requests", {}, format="json"
    )
    assert jr.status_code == 201

    event.registration_closes_at = timezone.now() - timedelta(minutes=1)
    event.save(update_fields=["registration_closes_at"])

    res = as_user(leader).patch(
        f"/api/v1/teams/join-requests/{data(jr)['id']}/review",
        {"status": "ACCEPTED"},
        format="json",
    )
    assert res.status_code == 409
    assert error(res)["code"] == "CONFLICT"


def test_volunteer_join_request_review_returns_409_on_missing_payment_config():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    requester = make_user()
    volunteer = make_user(role=User.Role.VOLUNTEER)

    created = as_user(leader).post(
        "/api/v1/teams", registration_payload(event, name="Volunteer Pay"), format="json"
    )
    team = Team.objects.get(pk=data(created)["id"])
    team.assigned_volunteer = volunteer
    team.save(update_fields=["assigned_volunteer"])

    jr = as_user(requester).post(
        f"/api/v1/teams/{team.pk}/join-requests", {}, format="json"
    )
    assert jr.status_code == 201

    PaymentConfig.objects.filter(
        event=event, payment_type=PaymentConfig.PaymentType.JOINER
    ).update(is_active=False)

    res = as_user(volunteer).patch(
        f"/api/v1/volunteer/team-join-requests/{data(jr)['id']}/review",
        {"status": "ACCEPTED"},
        format="json",
    )
    assert res.status_code == 409
    assert error(res)["code"] == "CONFLICT"

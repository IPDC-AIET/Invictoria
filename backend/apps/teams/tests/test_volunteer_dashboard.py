"""End-to-end backend tests for Admin Volunteer Assignment & Volunteer Dashboard."""

import pytest
from rest_framework.test import APIClient

from apps.payments.models import MemberPayment, PaymentConfig
from apps.scores.models import Score
from apps.teams.models import Team
from apps.users.models import User
from tests.factories import (
    PASSWORD,
    make_admin,
    make_criterion,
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


def as_user(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def setup_approved_paid_team(event, name="Alpha Squad", member_2=None):
    leader = make_user(role=User.Role.PARTICIPANT)
    team = make_team(event, leader=leader, member_2=member_2, name=name)
    team.approval_status = Team.ApprovalStatus.APPROVED
    team.save(update_fields=["approval_status"])
    make_payment(
        event,
        team,
        leader,
        status=MemberPayment.Status.VERIFIED,
        payment_type=PaymentConfig.PaymentType.PAIR_TOTAL if member_2 else PaymentConfig.PaymentType.SOLO,
    )
    if member_2:
        make_payment(
            event,
            team,
            member_2,
            status=MemberPayment.Status.VERIFIED,
            payment_type=PaymentConfig.PaymentType.JOINER,
            proof_owner=leader,
        )
    return team, leader


def test_complete_admin_volunteer_workflow_and_permissions():
    event = make_event()
    make_payment_configs(event)
    round_obj = make_round(event)
    criterion = make_criterion(round_obj, max_score=25)

    admin = make_admin()
    user_candidate = make_user(role=User.Role.USER)
    participant_user = make_user(role=User.Role.PARTICIPANT)

    team_1, leader_1 = setup_approved_paid_team(event, name="Logic Warriors")
    team_2, leader_2 = setup_approved_paid_team(event, name="Debate Titans")
    unassigned_team, unassigned_leader = setup_approved_paid_team(event, name="Shadow Squad")

    # 1. Admin lists users & promotes USER -> VOLUNTEER
    users_res = as_user(admin).get("/api/v1/admin/users")
    assert users_res.status_code == 200
    assert data(users_res)["count"] >= 4

    conflict_promote = as_user(admin).patch(
        f"/api/v1/admin/users/{participant_user.pk}/role",
        {"role": "VOLUNTEER"},
        format="json",
    )
    assert conflict_promote.status_code == 409

    promote_res = as_user(admin).patch(
        f"/api/v1/admin/users/{user_candidate.pk}/role",
        {"role": "VOLUNTEER"},
        format="json",
    )
    assert promote_res.status_code == 200
    assert data(promote_res)["role"] == "VOLUNTEER"
    user_candidate.refresh_from_db()
    assert user_candidate.role == User.Role.VOLUNTEER

    # 2. Admin assigns two teams to that volunteer
    assign_1 = as_user(admin).patch(
        f"/api/v1/admin/teams/{team_1.pk}/assign-volunteer",
        {"volunteer_id": str(user_candidate.pk)},
        format="json",
    )
    assert assign_1.status_code == 200
    assert data(assign_1)["assigned_volunteer"]["id"] == str(user_candidate.pk)

    bulk_assign = as_user(admin).post(
        f"/api/v1/admin/volunteers/{user_candidate.pk}/teams",
        {"assign_team_ids": [str(team_1.pk), str(team_2.pk)], "unassign_team_ids": []},
        format="json",
    )
    assert bulk_assign.status_code == 200
    assert {t["id"] for t in data(bulk_assign)} == {str(team_1.pk), str(team_2.pk)}

    # 3. Volunteer logs in via JWT and sees ONLY their two assigned teams
    jwt_client = APIClient()
    login_res = jwt_client.post(
        "/api/v1/auth/login",
        {"email": user_candidate.email, "password": PASSWORD},
        format="json",
    )
    assert login_res.status_code == 200
    access_token = data(login_res)["access"]
    auth_header = f"Bearer {access_token}"

    dash_res = jwt_client.get("/api/v1/volunteer/dashboard", HTTP_AUTHORIZATION=auth_header)
    assert dash_res.status_code == 200
    dash = data(dash_res)
    assert dash["stats"]["total_assigned_teams"] == 2
    assert dash["stats"]["total_participants"] == 2
    assert {t["id"] for t in dash["assigned_teams"]} == {str(team_1.pk), str(team_2.pk)}
    assert str(unassigned_team.pk) not in {t["id"] for t in dash["assigned_teams"]}

    # 4. Volunteer adds a participant to an assigned team & duplicate/full prevented
    add_res = jwt_client.post(
        f"/api/v1/volunteer/teams/{team_1.pk}/participants",
        {
            "full_name": "Meera Nair",
            "email": "meera.nair@example.com",
            "usn": "4AL23CS042",
            "department": "CSE",
            "contact_number": "9876543211",
        },
        format="json",
        HTTP_AUTHORIZATION=auth_header,
    )
    assert add_res.status_code == 201
    added_participant = data(add_res)
    assert added_participant["usn"] == "4AL23CS042"
    assert added_participant["role_in_team"] == "MEMBER_2"

    full_res = jwt_client.post(
        f"/api/v1/volunteer/teams/{team_1.pk}/participants",
        {
            "full_name": "Extra User",
            "email": "extra@example.com",
            "usn": "4AL23CS099",
            "department": "ISE",
            "contact_number": "9876543212",
        },
        format="json",
        HTTP_AUTHORIZATION=auth_header,
    )
    assert full_res.status_code == 409

    # 5. Volunteer updates participant information
    update_p = jwt_client.patch(
        f"/api/v1/volunteer/participants/{added_participant['id']}",
        {"team_id": str(team_1.pk), "full_name": "Meera K. Nair", "department": "ISE"},
        format="json",
        HTTP_AUTHORIZATION=auth_header,
    )
    assert update_p.status_code == 200
    assert data(update_p)["full_name"] == "Meera K. Nair"
    assert data(update_p)["department"] == "ISE"

    # 6. Volunteer deletes member_2, but cannot delete leader
    del_leader = jwt_client.delete(
        f"/api/v1/volunteer/teams/{team_1.pk}/participants/{leader_1.pk}",
        HTTP_AUTHORIZATION=auth_header,
    )
    assert del_leader.status_code == 409

    del_member2 = jwt_client.delete(
        f"/api/v1/volunteer/teams/{team_1.pk}/participants/{added_participant['id']}",
        HTTP_AUTHORIZATION=auth_header,
    )
    assert del_member2.status_code == 200
    team_1.refresh_from_db()
    assert team_1.member_2_id is None
    assert team_1.team_size == 1

    # 7. Volunteer creates and updates event scores for an assigned team
    score_create = jwt_client.post(
        "/api/v1/volunteer/scores",
        {
            "team_id": str(team_1.pk),
            "round_id": str(round_obj.pk),
            "criterion_id": str(criterion.pk),
            "points": "21.50",
            "feedback": "Strong rebuttal structure",
        },
        format="json",
        HTTP_AUTHORIZATION=auth_header,
    )
    assert score_create.status_code == 201
    created_score = data(score_create)
    assert created_score["points"] == 21.5
    assert created_score["updated_by_name"] == user_candidate.full_name
    assert created_score["updated_by_role"] == "Volunteer"

    score_exceed = jwt_client.post(
        "/api/v1/volunteer/scores",
        {
            "team_id": str(team_2.pk),
            "round_id": str(round_obj.pk),
            "criterion_id": str(criterion.pk),
            "points": "30.00",
        },
        format="json",
        HTTP_AUTHORIZATION=auth_header,
    )
    assert score_exceed.status_code == 400

    score_patch = jwt_client.patch(
        f"/api/v1/volunteer/scores/{created_score['id']}",
        {"points": "23.00", "feedback": "Updated after cross-ex"},
        format="json",
        HTTP_AUTHORIZATION=auth_header,
    )
    assert score_patch.status_code == 200
    assert data(score_patch)["points"] == 23.0
    assert Score.objects.get(pk=created_score["id"]).updated_by_user_id == user_candidate.pk

    # 8. Volunteer attempts to access/modify/score an unassigned team -> 403
    assert (
        jwt_client.get(
            f"/api/v1/volunteer/teams/{unassigned_team.pk}", HTTP_AUTHORIZATION=auth_header
        ).status_code
        == 403
    )
    assert (
        jwt_client.post(
            f"/api/v1/volunteer/teams/{unassigned_team.pk}/participants",
            {
                "full_name": "Blocked User",
                "email": "blocked@example.com",
                "usn": "4AL23CS888",
                "department": "CSE",
                "contact_number": "9876543219",
            },
            format="json",
            HTTP_AUTHORIZATION=auth_header,
        ).status_code
        == 403
    )
    assert (
        jwt_client.patch(
            f"/api/v1/volunteer/participants/{unassigned_leader.pk}",
            {"full_name": "Hacked"},
            format="json",
            HTTP_AUTHORIZATION=auth_header,
        ).status_code
        == 403
    )
    assert (
        jwt_client.post(
            "/api/v1/volunteer/scores",
            {
                "team_id": str(unassigned_team.pk),
                "round_id": str(round_obj.pk),
                "criterion_id": str(criterion.pk),
                "points": "10.00",
            },
            format="json",
            HTTP_AUTHORIZATION=auth_header,
        ).status_code
        == 403
    )

    # 9. Volunteer attempts to access admin-only routes -> 403
    assert (
        jwt_client.get("/api/v1/admin/users", HTTP_AUTHORIZATION=auth_header).status_code == 403
    )
    assert (
        jwt_client.patch(
            f"/api/v1/admin/users/{participant_user.pk}/role",
            {"role": "VOLUNTEER"},
            format="json",
            HTTP_AUTHORIZATION=auth_header,
        ).status_code
        == 403
    )
    assert (
        jwt_client.patch(
            f"/api/v1/admin/teams/{unassigned_team.pk}/assign-volunteer",
            {"volunteer_id": str(user_candidate.pk)},
            format="json",
            HTTP_AUTHORIZATION=auth_header,
        ).status_code
        == 403
    )

    # 10 & 11. Admin removes one assignment; volunteer refreshes and sees updated list
    unassign_res = as_user(admin).patch(
        f"/api/v1/admin/teams/{team_2.pk}/assign-volunteer",
        {"volunteer_id": None},
        format="json",
    )
    assert unassign_res.status_code == 200
    assert data(unassign_res)["assigned_volunteer"] is None

    dash_after = jwt_client.get("/api/v1/volunteer/dashboard", HTTP_AUTHORIZATION=auth_header)
    assert dash_after.status_code == 200
    assert {t["id"] for t in data(dash_after)["assigned_teams"]} == {str(team_1.pk)}

    # 12. Admin revokes volunteer role -> remaining assignments cleared & existing JWT loses access
    revoke_res = as_user(admin).patch(
        f"/api/v1/admin/users/{user_candidate.pk}/role",
        {"role": "USER"},
        format="json",
    )
    assert revoke_res.status_code == 200
    assert data(revoke_res)["role"] == "USER"
    team_1.refresh_from_db()
    assert team_1.assigned_volunteer_id is None

    revoked_access = jwt_client.get(
        "/api/v1/volunteer/dashboard", HTTP_AUTHORIZATION=auth_header
    )
    assert revoked_access.status_code == 403


def test_unauthenticated_and_participant_requests_rejected():
    event = make_event()
    make_payment_configs(event)
    team, leader = setup_approved_paid_team(event)

    anon = APIClient()
    assert anon.get("/api/v1/volunteer/dashboard").status_code == 401
    assert anon.get("/api/v1/admin/users").status_code == 401

    assert as_user(leader).get("/api/v1/volunteer/dashboard").status_code == 403
    assert as_user(leader).get(f"/api/v1/volunteer/teams/{team.pk}").status_code == 403
    assert as_user(leader).get("/api/v1/volunteer/scores").status_code == 403

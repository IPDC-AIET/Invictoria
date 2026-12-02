"""End-to-end tests for Admin Management Dashboard APIs, workflows, and RBAC."""

import pytest
from rest_framework.test import APIClient

from apps.common.services import record_audit
from apps.payments.models import MemberPayment, PaymentConfig
from apps.scores.models import Score
from apps.teams.models import Team
from apps.users.admin_models import Admin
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


def test_admin_user_lifecycle_role_transitions_and_super_admin_guard():
    admin = make_admin(role=Admin.Role.ADMIN)
    super_admin = make_admin(role=Admin.Role.SUPER_ADMIN)

    # 1. Admin creates a user
    create_res = as_user(admin).post(
        "/api/v1/admin/users",
        {
            "email": "created.user@example.com",
            "password": "StrongPassword123!",
            "full_name": "Created User",
            "usn": "4AL23CS001",
            "department": "CSE",
            "contact_number": "9876543210",
            "role": "USER",
        },
        format="json",
    )
    assert create_res.status_code == 201
    created_id = data(create_res)["id"]
    assert data(create_res)["role"] == "USER"
    assert "password" not in data(create_res)

    # Duplicate USN/email rejected
    dup_res = as_user(admin).post(
        "/api/v1/admin/users",
        {
            "email": "created.user@example.com",
            "password": "StrongPassword123!",
            "full_name": "Duplicate",
            "usn": "4AL23CS001",
            "department": "CSE",
            "contact_number": "9876543210",
        },
        format="json",
    )
    assert dup_res.status_code == 400

    # 2. Filter by is_active and role
    list_res = as_user(admin).get("/api/v1/admin/users?is_active=true&search=Created")
    assert list_res.status_code == 200
    assert data(list_res)["count"] == 1

    # 3. View detail & update user
    detail_res = as_user(admin).get(f"/api/v1/admin/users/{created_id}")
    assert detail_res.status_code == 200
    assert data(detail_res)["email"] == "created.user@example.com"

    patch_res = as_user(admin).patch(
        f"/api/v1/admin/users/{created_id}",
        {"department": "ISE"},
        format="json",
    )
    assert patch_res.status_code == 200
    assert data(patch_res)["department"] == "ISE"

    # 4. Promote USER -> VOLUNTEER, assign team, then deactivate clears team
    event = make_event()
    make_payment_configs(event)
    team = make_team(event, name="Team Alpha")

    prom = as_user(admin).patch(
        f"/api/v1/admin/users/{created_id}/role",
        {"role": "VOLUNTEER"},
        format="json",
    )
    assert prom.status_code == 200
    assert data(prom)["role"] == "VOLUNTEER"

    as_user(admin).patch(
        f"/api/v1/admin/teams/{team.pk}/assign-volunteer",
        {"volunteer_id": created_id},
        format="json",
    )
    team.refresh_from_db()
    assert str(team.assigned_volunteer_id) == created_id

    deact = as_user(admin).patch(
        f"/api/v1/admin/users/{created_id}",
        {"is_active": False},
        format="json",
    )
    assert deact.status_code == 200
    assert data(deact)["is_active"] is False
    team.refresh_from_db()
    assert team.assigned_volunteer_id is None

    # 5. Safe delete: team leader cannot be deleted (409), unassigned user can be deleted (204)
    leader_del = as_user(admin).delete(f"/api/v1/admin/users/{team.leader_id}")
    assert leader_del.status_code == 409

    user_del = as_user(admin).delete(f"/api/v1/admin/users/{created_id}")
    assert user_del.status_code == 204
    assert not User.objects.filter(pk=created_id).exists()

    # 6. Super Admin management of admin accounts & self-modification guard
    assert as_user(admin).get("/api/v1/admin/admins").status_code == 403
    assert as_user(super_admin).get("/api/v1/admin/admins").status_code == 200

    self_demote = as_user(super_admin).patch(
        f"/api/v1/admin/admins/{super_admin.pk}",
        {"role": "ADMIN"},
        format="json",
    )
    assert self_demote.status_code == 409

    other_update = as_user(super_admin).patch(
        f"/api/v1/admin/admins/{admin.pk}",
        {"role": "SUPER_ADMIN"},
        format="json",
    )
    assert other_update.status_code == 200
    admin.refresh_from_db()
    assert admin.role == Admin.Role.SUPER_ADMIN


def test_admin_team_and_global_participant_management():
    admin = make_admin()
    event = make_event()
    make_payment_configs(event)
    leader_1 = make_user(role=User.Role.USER)
    leader_2 = make_user(role=User.Role.USER)
    volunteer = make_user(role=User.Role.VOLUNTEER)

    # Create two solo teams via Admin API
    t1_res = as_user(admin).post(
        "/api/v1/admin/teams",
        {
            "event_id": str(event.pk),
            "name": "Orators One",
            "institution": "AIET",
            "leader_email": leader_1.email,
            "assigned_volunteer_id": str(volunteer.pk),
            "approval_status": "APPROVED",
        },
        format="json",
    )
    assert t1_res.status_code == 201
    t1_id = data(t1_res)["id"]

    t2_res = as_user(admin).post(
        "/api/v1/admin/teams",
        {
            "event_id": str(event.pk),
            "name": "Orators Two",
            "institution": "AIET",
            "leader_id": str(leader_2.pk),
        },
        format="json",
    )
    assert t2_res.status_code == 201
    t2_id = data(t2_res)["id"]

    # Add second member to Team 1
    p_add = as_user(admin).post(
        "/api/v1/admin/participants",
        {
            "team_id": t1_id,
            "full_name": "Member Two",
            "email": "m2.global@example.com",
            "usn": "4AL23CS099",
            "department": "CSE",
            "contact_number": "9876500001",
        },
        format="json",
    )
    assert p_add.status_code == 201
    m2_id = data(p_add)["id"]

    # List all participants globally
    p_list = as_user(admin).get("/api/v1/admin/participants")
    assert p_list.status_code == 200
    assert data(p_list)["count"] == 3

    # Update & move MEMBER_2 from Team 1 -> Team 2
    p_move = as_user(admin).patch(
        f"/api/v1/admin/participants/{m2_id}",
        {"team_id": t1_id, "move_to_team_id": t2_id, "department": "ECE"},
        format="json",
    )
    assert p_move.status_code == 200
    assert data(p_move)["team_id"] == t2_id
    assert data(p_move)["department"] == "ECE"

    # Team 1 detail reflects 1 member now
    t1_detail = as_user(admin).get(f"/api/v1/admin/teams/{t1_id}")
    assert t1_detail.status_code == 200
    assert len(data(t1_detail)["participants"]) == 1

    # Remove MEMBER_2 from Team 2
    p_del = as_user(admin).delete(f"/api/v1/admin/teams/{t2_id}/participants/{m2_id}")
    assert p_del.status_code == 200
    assert data(p_del)["team_size"] == 1

    # Leader cannot be removed (409)
    leader_rem = as_user(admin).delete(
        f"/api/v1/admin/teams/{t2_id}/participants/{leader_2.pk}"
    )
    assert leader_rem.status_code == 409

    # Delete Team 2 safely (no scores or verified payments)
    t2_del = as_user(admin).delete(f"/api/v1/admin/teams/{t2_id}")
    assert t2_del.status_code == 204
    assert not Team.objects.filter(pk=t2_id).exists()


def test_admin_event_round_criterion_score_and_dashboard_endpoints():
    admin = make_admin()

    # Create Event
    ev_res = as_user(admin).post(
        "/api/v1/admin/events",
        {
            "title": "Invictoria Grand Debate",
            "venue": "Main Auditorium",
            "description": "Annual tournament",
        },
        format="json",
    )
    assert ev_res.status_code == 201
    ev_id = data(ev_res)["id"]

    # Create Round & Criterion
    from datetime import timedelta
    from django.utils import timezone

    now = timezone.now()
    r_res = as_user(admin).post(
        "/api/v1/admin/rounds",
        {
            "event_id": ev_id,
            "name": "Finals",
            "sequence": 1,
            "starts_at": (now - timedelta(minutes=10)).isoformat(),
            "ends_at": (now + timedelta(hours=2)).isoformat(),
            "status": "PUBLISHED",
            "is_scoring_open": True,
        },
        format="json",
    )
    assert r_res.status_code == 201
    round_id = data(r_res)["id"]

    c_res = as_user(admin).post(
        f"/api/v1/admin/rounds/{round_id}/criteria",
        {
            "criterion_key": "rebuttal",
            "label": "Rebuttal",
            "max_score": "30.00",
            "weight": "1.00",
            "sort_order": 1,
        },
        format="json",
    )
    assert c_res.status_code == 201
    crit_id = data(c_res)["id"]

    # Setup approved & paid team
    event = make_event() if False else None
    leader = make_user(role=User.Role.PARTICIPANT)
    from apps.competition.models import Event

    ev_obj = Event.objects.get(pk=ev_id)
    team = make_team(ev_obj, leader=leader, approval_status=Team.ApprovalStatus.APPROVED)
    make_payment(
        ev_obj,
        team,
        leader,
        status=MemberPayment.Status.VERIFIED,
        payment_type=PaymentConfig.PaymentType.SOLO,
    )

    # Create and update score
    sc_create = as_user(admin).post(
        "/api/v1/admin/scores",
        {
            "team_id": str(team.pk),
            "round_id": round_id,
            "criterion_id": crit_id,
            "points": 24,
            "feedback": "Sharp rebuttal",
        },
        format="json",
    )
    assert sc_create.status_code == 201
    sc_id = data(sc_create)["id"]

    sc_update = as_user(admin).patch(
        f"/api/v1/admin/scores/{sc_id}",
        {"points": 27},
        format="json",
    )
    assert sc_update.status_code == 200
    assert data(sc_update)["points"] == 27.0

    # List global scores & history
    scores_list = as_user(admin).get(f"/api/v1/admin/scores?event_id={ev_id}")
    assert scores_list.status_code == 200
    assert len(data(scores_list)["results"]) == 1
    assert len(data(scores_list)["history"]) >= 2

    # Summary & Activity Logs (ensure sensitive keys stripped)
    record_audit(
        admin,
        "USER_UPDATED",
        target_user=leader,
        changes={"password_hash": "SECRET", "department": "CSE"},
    )
    summary_res = as_user(admin).get("/api/v1/admin/dashboard/summary")
    assert summary_res.status_code == 200
    stats = data(summary_res)["stats"]
    assert stats["total_scores_recorded"] >= 1
    assert stats["total_events"] >= 1

    act_res = as_user(admin).get("/api/v1/admin/dashboard/activity?page=1")
    assert act_res.status_code == 200
    for item in data(act_res)["results"]:
        assert "password_hash" not in item.get("changes", {})


def test_non_admins_cannot_access_any_admin_endpoint():
    regular_user = make_user(role=User.Role.USER)
    volunteer = make_user(role=User.Role.VOLUNTEER)

    admin_endpoints = [
        ("get", "/api/v1/admin/dashboard/summary"),
        ("get", "/api/v1/admin/dashboard/activity"),
        ("get", "/api/v1/admin/users"),
        ("post", "/api/v1/admin/users"),
        ("get", "/api/v1/admin/teams"),
        ("post", "/api/v1/admin/teams"),
        ("get", "/api/v1/admin/participants"),
        ("post", "/api/v1/admin/participants"),
        ("get", "/api/v1/admin/events"),
        ("post", "/api/v1/admin/events"),
        ("get", "/api/v1/admin/scores"),
        ("get", "/api/v1/admin/admins"),
    ]

    for method, url in admin_endpoints:
        unauth_res = getattr(APIClient(), method)(url)
        assert unauth_res.status_code == 401

        user_res = getattr(as_user(regular_user), method)(url, {}, format="json")
        assert user_res.status_code == 403

        vol_res = getattr(as_user(volunteer), method)(url, {}, format="json")
        assert vol_res.status_code == 403


def test_volunteer_assignment_isolation_and_immediate_revocation():
    admin = make_admin()
    event = make_event()
    make_payment_configs(event)

    vol_a = make_user(role=User.Role.VOLUNTEER, full_name="Volunteer Alpha")
    vol_b = make_user(role=User.Role.VOLUNTEER, full_name="Volunteer Beta")
    regular = make_user(role=User.Role.USER, full_name="Regular User")
    team_1 = make_team(event, name="Debate Hawks")
    team_2 = make_team(event, name="Debate Owls")

    # Bulk assign both teams to Volunteer Alpha
    bulk_res = as_user(admin).post(
        f"/api/v1/admin/volunteers/{vol_a.pk}/teams",
        {"assign_team_ids": [str(team_1.pk), str(team_2.pk)], "unassign_team_ids": []},
        format="json",
    )
    assert bulk_res.status_code == 200
    assert len(data(bulk_res)) == 2

    # Volunteer Alpha sees both; Volunteer Beta sees neither and gets 403 on direct access
    a_teams = as_user(vol_a).get("/api/v1/volunteer/teams")
    assert a_teams.status_code == 200
    assert {t["id"] for t in data(a_teams)["results"]} == {str(team_1.pk), str(team_2.pk)}

    b_teams = as_user(vol_b).get("/api/v1/volunteer/teams")
    assert b_teams.status_code == 200
    assert data(b_teams)["results"] == []
    assert as_user(vol_b).get(f"/api/v1/volunteer/teams/{team_1.pk}").status_code == 403

    # Reassign team_2 to Volunteer Beta -> Alpha loses access immediately
    reassign_res = as_user(admin).patch(
        f"/api/v1/admin/teams/{team_2.pk}/assign-volunteer",
        {"volunteer_id": str(vol_b.pk)},
        format="json",
    )
    assert reassign_res.status_code == 200
    assert as_user(vol_a).get(f"/api/v1/volunteer/teams/{team_2.pk}").status_code == 403
    assert as_user(vol_b).get(f"/api/v1/volunteer/teams/{team_2.pk}").status_code == 200

    # Revoke Volunteer Alpha's role -> loses all assignments and volunteer endpoint access
    from rest_framework_simplejwt.tokens import RefreshToken

    stale_token = str(RefreshToken.for_user(vol_a).access_token)
    revoke_res = as_user(admin).patch(
        f"/api/v1/admin/users/{vol_a.pk}/role",
        {"role": "USER"},
        format="json",
    )
    assert revoke_res.status_code == 200
    team_1.refresh_from_db()
    vol_a.refresh_from_db()
    assert team_1.assigned_volunteer_id is None
    assert as_user(vol_a).get("/api/v1/volunteer/teams").status_code == 403
    jwt_client = APIClient()
    jwt_client.credentials(HTTP_AUTHORIZATION=f"Bearer {stale_token}")
    assert jwt_client.get("/api/v1/volunteer/teams").status_code == 403

    # Regular user & volunteer cannot escalate own role
    assert (
        as_user(regular)
        .patch(
            f"/api/v1/admin/users/{regular.pk}/role",
            {"role": "VOLUNTEER"},
            format="json",
        )
        .status_code
        == 403
    )
    assert (
        as_user(vol_b)
        .patch(
            f"/api/v1/admin/users/{vol_b.pk}/role",
            {"role": "USER"},
            format="json",
        )
        .status_code
        == 403
    )


def test_identifier_search_score_validation_and_activity_filtering():
    admin = make_admin(full_name="Chief Auditor")
    event = make_event()
    make_payment_configs(event)
    rnd = make_round(event, is_scoring_open=True, status="PUBLISHED")
    crit = make_criterion(rnd, criterion_key="logic", label="Logic", max_score=20)

    user = make_user(full_name="Identifier Target")
    short_user_id = str(user.pk).split("-")[0].upper()
    u_search = as_user(admin).get(f"/api/v1/admin/users?search={short_user_id}")
    assert u_search.status_code == 200
    assert any(u["id"] == str(user.pk) for u in data(u_search)["results"])

    team = make_team(event, name="Unpaid Team", approval_status=Team.ApprovalStatus.PENDING)
    short_team_id = str(team.pk).split("-")[0].upper()
    t_search = as_user(admin).get(f"/api/v1/admin/teams?search={short_team_id}")
    assert t_search.status_code == 200
    assert any(t["id"] == str(team.pk) for t in data(t_search)["results"])

    # Score rejected for pending/unpaid team
    bad_team_score = as_user(admin).post(
        "/api/v1/admin/scores",
        {
            "team_id": str(team.pk),
            "round_id": str(rnd.pk),
            "criterion_id": str(crit.pk),
            "points": 10,
        },
        format="json",
    )
    assert bad_team_score.status_code == 409

    # Approve and verify payment, then test invalid points (> max_score and negative)
    team.approval_status = Team.ApprovalStatus.APPROVED
    team.save(update_fields=["approval_status"])
    make_payment(
        event,
        team,
        team.leader,
        status=MemberPayment.Status.VERIFIED,
        payment_type=PaymentConfig.PaymentType.SOLO,
    )

    over_max = as_user(admin).post(
        "/api/v1/admin/scores",
        {
            "team_id": str(team.pk),
            "round_id": str(rnd.pk),
            "criterion_id": str(crit.pk),
            "points": 25,
        },
        format="json",
    )
    assert over_max.status_code == 400

    neg_pts = as_user(admin).post(
        "/api/v1/admin/scores",
        {
            "team_id": str(team.pk),
            "round_id": str(rnd.pk),
            "criterion_id": str(crit.pk),
            "points": -2,
        },
        format="json",
    )
    assert neg_pts.status_code == 400

    # Activity filtering with pagination + actor + search
    for idx in range(22):
        record_audit(admin, "TEAM_UPDATED", target_team=team, changes={"step": idx})
    record_audit(admin, "USER_UPDATED", target_user=user, changes={"note": "needle_match"})

    filtered_act = as_user(admin).get(
        "/api/v1/admin/dashboard/activity?page=1&actor=Chief&search=Identifier"
    )
    assert filtered_act.status_code == 200
    assert data(filtered_act)["count"] >= 1
    assert any("Identifier" in item["detail"] for item in data(filtered_act)["results"])


def test_user_delete_supports_both_admin_roles_and_rejects_related_records(monkeypatch):
    """Deletion must not rely on Django's collector or its admin log table."""
    import uuid

    from apps.common.models import Certificate

    admin = make_admin(role=Admin.Role.ADMIN)
    super_admin = make_admin(role=Admin.Role.SUPER_ADMIN)

    def fail_model_delete(*args, **kwargs):
        raise AssertionError("User deletion must not run Django's collector.")

    monkeypatch.setattr(User, "delete", fail_model_delete)

    admin_target = make_user(role=User.Role.USER)
    admin_del = as_user(admin).delete(f"/api/v1/admin/users/{admin_target.pk}")
    assert admin_del.status_code == 204
    assert not User.objects.filter(pk=admin_target.pk).exists()

    super_target = make_user(role=User.Role.USER)
    super_del = as_user(super_admin).delete(
        f"/api/v1/admin/users/{super_target.pk}"
    )
    assert super_del.status_code == 204
    assert not User.objects.filter(pk=super_target.pk).exists()

    event = make_event()
    make_payment_configs(event)

    leader = make_user(role=User.Role.USER)
    member = make_user(role=User.Role.USER)
    make_team(event, leader=leader, member_2=member)
    member_del = as_user(admin).delete(f"/api/v1/admin/users/{member.pk}")
    assert member_del.status_code == 409
    assert User.objects.filter(pk=member.pk).exists()

    payer = make_user(role=User.Role.USER)
    payer_team = make_team(event)
    make_payment(event, payer_team, payer)
    payment_del = as_user(admin).delete(f"/api/v1/admin/users/{payer.pk}")
    assert payment_del.status_code == 409
    assert User.objects.filter(pk=payer.pk).exists()

    certificate_user = make_user(role=User.Role.USER)
    certificate_team = make_team(event)
    Certificate.objects.create(
        user=certificate_user,
        event=event,
        team=certificate_team,
        verification_code=f"CERT-{uuid.uuid4().hex}",
    )
    certificate_del = as_user(admin).delete(
        f"/api/v1/admin/users/{certificate_user.pk}"
    )
    assert certificate_del.status_code == 409
    assert User.objects.filter(pk=certificate_user.pk).exists()

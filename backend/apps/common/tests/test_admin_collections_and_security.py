"""Comprehensive tests for SUPER_ADMIN collections, safe deletes, QR upload, and actor context."""

from datetime import timedelta
from io import BytesIO
from unittest.mock import MagicMock, patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from PIL import Image
import pytest
from rest_framework.test import APIClient

from apps.announcements.models import Announcement
from apps.common.db_context import PostgresActorContextMiddleware, clear_postgres_actor, set_postgres_actor
from apps.common.models import Certificate, Notification
from apps.competition.models import Event, Match, Round, RoundCriteria, Topic
from apps.payments.models import MemberPayment, PaymentConfig
from apps.scores.models import Score
from apps.teams.models import Team, TeamJoinRequest
from apps.users.models import User
from tests.factories import (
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


def _png_file(name="qr.png"):
    buf = BytesIO()
    Image.new("RGB", (8, 8), "black").save(buf, format="PNG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/png")


def as_user(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def data(res):
    return res.json()["data"]


def test_topics_crud_round_linking_and_rbac():
    admin = make_admin()
    user = make_user(role=User.Role.USER)
    volunteer = make_user(role=User.Role.VOLUNTEER)
    event1 = make_event(title="Event One")
    event2 = make_event(title="Event Two")

    # Non-admins forbidden on admin endpoints
    assert APIClient().get("/api/v1/admin/topics").status_code == 401
    assert as_user(user).get("/api/v1/admin/topics").status_code == 403
    assert as_user(volunteer).post("/api/v1/admin/topics", {"title": "X"}).status_code == 403

    # Create draft & published topics
    t_res = as_user(admin).post(
        "/api/v1/admin/topics",
        {
            "event_id": str(event1.pk),
            "title": "AI Governance in Courts",
            "description": "Should autonomous systems assist sentencing?",
            "status": "DRAFT",
        },
        format="json",
    )
    assert t_res.status_code == 201
    topic_id = data(t_res)["id"]
    assert data(t_res)["status"] == "DRAFT"
    assert data(t_res)["published_at"] is None

    # Authenticated /topics hides drafts from non-admins
    assert len(data(as_user(user).get("/api/v1/topics"))) == 0

    # Publish via PATCH
    pub_res = as_user(admin).patch(
        f"/api/v1/admin/topics/{topic_id}",
        {"status": "PUBLISHED"},
        format="json",
    )
    assert pub_res.status_code == 200
    assert data(pub_res)["published_at"] is not None
    assert len(data(as_user(user).get("/api/v1/topics"))) == 1

    # Duplicate title in same event rejected
    dup_res = as_user(admin).post(
        "/api/v1/admin/topics",
        {"event_id": str(event1.pk), "title": "  ai   governance  in courts "},
        format="json",
    )
    assert dup_res.status_code == 400

    # Link topic to round in same event succeeds; wrong event fails
    rnd = make_round(event1)
    link_ok = as_user(admin).patch(
        f"/api/v1/admin/rounds/{rnd.pk}",
        {"topic_id": topic_id},
        format="json",
    )
    assert link_ok.status_code == 200
    assert data(link_ok)["topic_id"] == topic_id

    rnd2 = make_round(event2)
    link_bad = as_user(admin).patch(
        f"/api/v1/admin/rounds/{rnd2.pk}",
        {"topic_id": topic_id},
        format="json",
    )
    assert link_bad.status_code == 400

    # Linked topic cannot be deleted (409); after unlinking it deletes cleanly (204)
    assert as_user(admin).delete(f"/api/v1/admin/topics/{topic_id}").status_code == 409
    assert (
        as_user(admin).patch(f"/api/v1/admin/rounds/{rnd.pk}", {"topic_id": None}, format="json").status_code
        == 200
    )
    assert as_user(admin).delete(f"/api/v1/admin/topics/{topic_id}").status_code == 204
    assert not Topic.objects.filter(pk=topic_id).exists()


def test_matches_crud_winner_constraints_and_delete_protection():
    admin = make_admin()
    event = make_event()
    other_event = make_event()
    rnd = make_round(event)
    crit = make_criterion(rnd)
    t1 = make_team(event, name="Alpha", approval_status=Team.ApprovalStatus.APPROVED)
    t2 = make_team(event, name="Beta", approval_status=Team.ApprovalStatus.APPROVED)
    t_other = make_team(other_event, name="Gamma")

    make_payment(event, t1, t1.leader, status=MemberPayment.Status.VERIFIED)

    # Cross-event team & same-team rejected
    assert (
        as_user(admin)
        .post(
            "/api/v1/admin/matches",
            {"round_id": str(rnd.pk), "team_a_id": str(t1.pk), "team_b_id": str(t_other.pk)},
            format="json",
        )
        .status_code
        == 400
    )
    assert (
        as_user(admin)
        .post(
            "/api/v1/admin/matches",
            {"round_id": str(rnd.pk), "team_a_id": str(t1.pk), "team_b_id": str(t1.pk)},
            format="json",
        )
        .status_code
        == 400
    )

    m_res = as_user(admin).post(
        "/api/v1/admin/matches",
        {
            "round_id": str(rnd.pk),
            "team_a_id": str(t1.pk),
            "team_b_id": str(t2.pk),
            "status": "SCHEDULED",
        },
        format="json",
    )
    assert m_res.status_code == 201
    match_id = data(m_res)["id"]

    # Winner cannot be set while SCHEDULED
    assert (
        as_user(admin)
        .patch(
            f"/api/v1/admin/matches/{match_id}",
            {"winner_team_id": str(t1.pk)},
            format="json",
        )
        .status_code
        == 400
    )

    # Setting COMPLETED + valid winner succeeds
    win_res = as_user(admin).patch(
        f"/api/v1/admin/matches/{match_id}",
        {"status": "COMPLETED", "winner_team_id": str(t1.pk)},
        format="json",
    )
    assert win_res.status_code == 200
    assert data(win_res)["winner_team"]["id"] == str(t1.pk)

    # List filter works
    assert data(as_user(admin).get(f"/api/v1/admin/matches?round_id={rnd.pk}"))["count"] == 1

    # Scored match cannot be deleted (409); unscored deletes cleanly (204)
    sc = Score.objects.create(team=t1, round=rnd, criterion=crit, match_id=match_id, points="12.00")
    assert as_user(admin).delete(f"/api/v1/admin/matches/{match_id}").status_code == 409
    sc.delete()
    assert as_user(admin).delete(f"/api/v1/admin/matches/{match_id}").status_code == 204
    assert not Match.objects.filter(pk=match_id).exists()


def test_global_join_requests_certificates_and_notifications():
    admin = make_admin()
    event = make_event(
        is_completed=False,
        registration_closes_at=timezone.now() + timedelta(minutes=30),
    )
    make_payment_configs(event)
    leader = make_user(role=User.Role.PARTICIPANT)
    requester = make_user(role=User.Role.USER)
    team = make_team(event, leader=leader, approval_status=Team.ApprovalStatus.APPROVED)
    jr = TeamJoinRequest.objects.create(team=team, event=event, requester=requester)

    # Global join request queue
    jr_list = as_user(admin).get("/api/v1/admin/team-join-requests?status=PENDING")
    assert jr_list.status_code == 200
    assert data(jr_list)["count"] == 1
    assert data(jr_list)["results"][0]["id"] == str(jr.pk)
    assert as_user(requester).get("/api/v1/admin/team-join-requests").status_code == 403

    # Payment approval does NOT issue certificates before event completion
    pay = make_payment(event, team, leader, status=MemberPayment.Status.SUBMITTED)
    assert as_user(admin).post(f"/api/v1/admin/payments/{pay.pk}/approve", {}, format="json").status_code == 200
    assert Certificate.objects.count() == 0

    # Issuing before completion is refused (409)
    assert (
        as_user(admin).post("/api/v1/admin/certificates/issue", {"event_id": str(event.pk)}, format="json").status_code
        == 409
    )

    # Marking event completed auto-issues Participation certificates & notifications
    comp_res = as_user(admin).patch(
        f"/api/v1/admin/events/{event.pk}", {"is_completed": True}, format="json"
    )
    assert comp_res.status_code == 200
    assert Certificate.objects.filter(event=event, user=leader).count() == 1
    cert = Certificate.objects.get(event=event, user=leader)
    assert cert.achievement_label == "Participation"

    # Admin certificate list & verification + immutability (no PATCH/DELETE)
    cert_list = as_user(admin).get(f"/api/v1/admin/certificates?search={cert.verification_code}")
    assert cert_list.status_code == 200
    assert data(cert_list)["count"] == 1

    verify_pub = APIClient().get(f"/api/v1/certificates/verify?code={cert.verification_code}")
    assert verify_pub.status_code == 200
    assert data(verify_pub)["valid"] is True
    assert data(verify_pub)["achievement_label"] == "Participation"

    verify_missing = as_user(admin).get("/api/v1/admin/certificates/verify?code=NOPE")
    assert verify_missing.status_code == 200
    assert data(verify_missing)["valid"] is False

    assert len(data(as_user(leader).get("/api/v1/certificates/me"))) == 1

    # Notifications inbox (user-owned) & admin read-only visibility
    inbox = as_user(leader).get("/api/v1/notifications")
    assert inbox.status_code == 200
    assert data(inbox)["unread_count"] >= 1
    note_id = data(inbox)["results"][0]["id"]

    # Another user cannot mark leader's notification
    assert as_user(requester).patch(f"/api/v1/notifications/{note_id}/read", {"is_read": True}, format="json").status_code == 404

    assert as_user(leader).patch(f"/api/v1/notifications/{note_id}/read", {"is_read": True}, format="json").status_code == 200
    assert as_user(leader).post("/api/v1/notifications/read-all", {}, format="json").status_code == 200

    admin_notes = as_user(admin).get("/api/v1/admin/notifications?type=CERTIFICATE")
    assert admin_notes.status_code == 200
    assert data(admin_notes)["count"] == 1
    # Admin cannot arbitrarily modify/delete notifications
    assert as_user(admin).post("/api/v1/admin/notifications", {"title": "fake"}, format="json").status_code == 405


def test_payment_config_active_flag_qr_upload_and_safe_deletes():
    admin = make_admin()
    event = make_event()
    cfgs = make_payment_configs(event)
    solo_cfg = cfgs["SOLO"]

    # List exposes is_active & qr_image_path accurately
    cfg_list = as_user(admin).get(f"/api/v1/admin/payment-config?event_id={event.pk}")
    assert cfg_list.status_code == 200
    assert "is_active" in data(cfg_list)[0]
    assert "qr_image_path" in data(cfg_list)[0]

    # Upload QR image safely via storage
    up_res = as_user(admin).post(
        f"/api/v1/admin/payment-config/{solo_cfg.pk}/qr-image",
        {"qr_image": _png_file()},
        format="multipart",
    )
    assert up_res.status_code == 200
    assert data(up_res)["qr_image_path"].startswith("payment-qr/")
    assert data(up_res)["qr_image_url"] is not None

    # Non-image rejected
    bad_up = as_user(admin).post(
        f"/api/v1/admin/payment-config/{solo_cfg.pk}/qr-image",
        {"qr_image": SimpleUploadedFile("bad.txt", b"text", content_type="text/plain")},
        format="multipart",
    )
    assert bad_up.status_code == 400

    # Safe deletes: draft announcement -> 204; published -> 409
    ann_pub = Announcement.objects.create(title="Live", body="B", status="PUBLISHED", published_at=timezone.now(), author_admin=admin)
    ann_draft = Announcement.objects.create(title="Draft", body="B", status="DRAFT", author_admin=admin)
    assert as_user(admin).delete(f"/api/v1/admin/announcements/{ann_pub.pk}").status_code == 409
    assert as_user(admin).delete(f"/api/v1/admin/announcements/{ann_draft.pk}").status_code == 204

    # Safe delete: published round blocked (409), draft round with criterion deletes cleanly (204)
    rnd_pub = make_round(event, sequence=1, status=Round.Status.PUBLISHED)
    rnd_draft = make_round(event, sequence=2, status=Round.Status.DRAFT, is_scoring_open=False)
    crit_draft = make_criterion(rnd_draft, criterion_key="k1", label="K1")
    assert as_user(admin).delete(f"/api/v1/admin/rounds/{rnd_pub.pk}").status_code == 409
    assert as_user(admin).delete(f"/api/v1/admin/criteria/{crit_draft.pk}").status_code == 204
    assert as_user(admin).delete(f"/api/v1/admin/rounds/{rnd_draft.pk}").status_code == 204

    # Event with published round blocked (409); after unpublishing & deleting round, draft event deletes (204)
    assert as_user(admin).delete(f"/api/v1/admin/events/{event.pk}").status_code == 409
    as_user(admin).patch(f"/api/v1/admin/rounds/{rnd_pub.pk}", {"status": "DRAFT"}, format="json")
    assert as_user(admin).delete(f"/api/v1/admin/rounds/{rnd_pub.pk}").status_code == 204
    assert as_user(admin).delete(f"/api/v1/admin/events/{event.pk}").status_code == 204
    assert not Event.objects.filter(pk=event.pk).exists()


def test_score_safe_delete_respects_scoring_window():
    admin = make_admin()
    event = make_event()
    leader = make_user()
    team = make_team(event, leader=leader, approval_status=Team.ApprovalStatus.APPROVED)
    make_payment(event, team, leader, status=MemberPayment.Status.VERIFIED)
    rnd = make_round(event, status=Round.Status.PUBLISHED, is_scoring_open=True)
    crit = make_criterion(rnd)
    sc = Score.objects.create(team=team, round=rnd, criterion=crit, points="10.00")

    rnd.is_scoring_open = False
    rnd.save(update_fields=["is_scoring_open"])
    assert as_user(admin).delete(f"/api/v1/admin/scores/{sc.pk}").status_code == 409

    rnd.is_scoring_open = True
    rnd.save(update_fields=["is_scoring_open"])
    assert as_user(admin).delete(f"/api/v1/admin/scores/{sc.pk}").status_code == 204
    assert not Score.objects.filter(pk=sc.pk).exists()


def test_postgres_actor_context_sets_and_clears_without_leak():
    admin = make_admin()
    mock_cursor = MagicMock()
    mock_conn = MagicMock()
    mock_conn.vendor = "postgresql"
    mock_conn.in_atomic_block = False
    mock_conn.connection = object()
    mock_conn.cursor.return_value.__enter__.return_value = mock_cursor

    with patch("apps.common.db_context.connection", mock_conn):
        set_postgres_actor(admin)
        mock_cursor.execute.assert_called_with(
            "SELECT set_config('app.actor_admin_id', %s, %s), set_config('app.actor_user_id', %s, %s)",
            [str(admin.pk), False, "", False],
        )
        clear_postgres_actor()
        mock_cursor.execute.assert_called_with(
            "SELECT set_config('app.actor_admin_id', '', false), set_config('app.actor_user_id', '', false)"
        )

        # Middleware always clears even when downstream raises
        def boom(_req):
            raise RuntimeError("boom")

        mw = PostgresActorContextMiddleware(boom)
        mock_cursor.reset_mock()
        req = MagicMock()
        req.user = admin
        with pytest.raises(RuntimeError):
            mw(req)
        assert mock_cursor.execute.call_args_list[-1].args == (
            "SELECT set_config('app.actor_admin_id', '', false), set_config('app.actor_user_id', '', false)",
        )

"""Manual QR payment tests: proof upload, pair sharing, review and tickets."""

from io import BytesIO

import pytest
from django.core.files.base import ContentFile
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.test import APIClient

from apps.payments.models import MemberPayment, PaymentConfig
from apps.payments.storage import PROOF_FOLDER, proof_storage
from tests.factories import (
    make_admin,
    make_event,
    make_payment,
    make_payment_configs,
    make_team,
    make_user,
)

pytestmark = pytest.mark.django_db

def _png_bytes():
    buffer = BytesIO()
    Image.new("RGB", (2, 2), "white").save(buffer, format="PNG")
    return buffer.getvalue()


VALID_PNG = _png_bytes()


def data(response):
    return response.json()["data"]


def error(response):
    return response.json()["error"]


def as_user(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def proof_upload():
    return SimpleUploadedFile("proof.png", VALID_PNG, content_type="image/png")


def pair_team_with_rows():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    member = make_user()
    team = make_team(event, leader=leader, member_2=member)
    leader_row = make_payment(
        event,
        team,
        leader,
        payment_type=PaymentConfig.PaymentType.PAIR_TOTAL,
        amount_paise=5000,
        proof_amount_paise=10000,
    )
    member_row = make_payment(
        event,
        team,
        member,
        payment_type=PaymentConfig.PaymentType.JOINER,
        amount_paise=5000,
        proof_amount_paise=10000,
    )
    return event, team, leader, member, leader_row, member_row


def test_payment_config_is_server_managed_and_private_qr_url_is_generated():
    event = make_event()
    config = make_payment_configs(event)["PAIR_TOTAL"]

    response = as_user(make_user()).get(
        "/api/v1/payments/qr?payment_type=PAIR_TOTAL"
    )

    assert response.status_code == 200
    assert data(response)["id"] == str(config.pk)
    assert data(response)["amount_paise"] == 10000
    assert f"/api/v1/payments/qr-image/{config.pk}" in data(response)["qr_image_url"]
    assert data(response)["payee_upi_id"] == "invictoria@example"


def test_payment_config_endpoint_rejects_demo_payee_upi():
    event = make_event()
    config = make_payment_configs(event)["SOLO"]
    config.payee_upi_id = "invictoria-demo@upi"
    config.save(update_fields=["payee_upi_id"])

    response = as_user(make_user()).get("/api/v1/payments/qr?payment_type=SOLO")

    assert response.status_code == 409
    assert "not configured" in error(response)["message"]


def test_solo_proof_upload_marks_row_submitted():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    team = make_team(event, leader=leader)
    payment = make_payment(event, team, leader)

    response = as_user(leader).post(
        "/api/v1/payments/submit-proof",
        {"proof_image": proof_upload(), "payment_reference": "UPI-123"},
        format="multipart",
    )

    assert response.status_code == 201
    payment.refresh_from_db()
    assert payment.status == MemberPayment.Status.SUBMITTED
    assert payment.proof_path.startswith(f"{PROOF_FOLDER}/")
    assert payment.proof_owner_id == leader.pk
    assert payment.payment_reference == "UPI-123"


def test_webp_proof_upload_is_accepted():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    team = make_team(event, leader=leader)
    make_payment(event, team, leader)

    buffer = BytesIO()
    Image.new("RGB", (2, 2), "white").save(buffer, format="WEBP")
    webp_upload = SimpleUploadedFile(
        "proof.webp", buffer.getvalue(), content_type="image/webp"
    )

    response = as_user(leader).post(
        "/api/v1/payments/submit-proof",
        {"proof_image": webp_upload, "payment_reference": "NEF753CBB74217A4296B81F4E17370C65A1"},
        format="multipart",
    )

    assert response.status_code == 201


def test_utr_only_solo_submission_without_screenshot_works():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    team = make_team(event, leader=leader)
    payment = make_payment(event, team, leader)

    response = as_user(leader).post(
        "/api/v1/payments/submit-proof",
        {"payment_reference": "NEF753CBB74217A4296B81F4E17370C65A1"},
        format="multipart",
    )

    assert response.status_code == 201
    assert data(response)["status"] == MemberPayment.Status.SUBMITTED
    assert data(response)["proof_url"] is None
    assert data(response)["payment_reference"] == "NEF753CBB74217A4296B81F4E17370C65A1"
    payment.refresh_from_db()
    assert payment.status == MemberPayment.Status.SUBMITTED
    assert payment.payment_reference == "NEF753CBB74217A4296B81F4E17370C65A1"

    proof_download = as_user(make_admin()).get(f"/api/v1/admin/payments/{payment.pk}/proof")
    assert proof_download.status_code == 404


def test_utr_only_pair_submission_verifies_both_members_on_approval():
    event, team, leader, member, leader_row, member_row = pair_team_with_rows()

    submit = as_user(leader).post(
        "/api/v1/payments/submit-proof",
        {"payment_reference": "432198765432"},
        format="multipart",
    )
    assert submit.status_code == 201

    leader_row.refresh_from_db()
    member_row.refresh_from_db()
    assert leader_row.status == MemberPayment.Status.SUBMITTED
    assert member_row.status == MemberPayment.Status.SUBMITTED
    assert member_row.payment_reference == "432198765432"

    approve = as_user(make_admin()).post(
        f"/api/v1/admin/payments/{leader_row.pk}/approve", {}, format="json"
    )
    assert approve.status_code == 200
    leader_row.refresh_from_db()
    member_row.refresh_from_db()
    assert leader_row.status == MemberPayment.Status.VERIFIED
    assert member_row.status == MemberPayment.Status.VERIFIED


def test_submit_proof_requires_reference_when_no_image_is_uploaded():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    team = make_team(event, leader=leader)
    make_payment(event, team, leader)

    response = as_user(leader).post(
        "/api/v1/payments/submit-proof",
        {"payment_reference": "   "},
        format="multipart",
    )

    assert response.status_code == 400
    assert "payment_reference" in error(response)["details"]


def test_duplicate_payment_reference_is_rejected_with_conflict():
    event = make_event()
    make_payment_configs(event)
    leader1 = make_user()
    team1 = make_team(event, leader=leader1, name="Team One")
    make_payment(event, team1, leader1)
    leader2 = make_user()
    team2 = make_team(event, leader=leader2, name="Team Two")
    make_payment(event, team2, leader2)

    first = as_user(leader1).post(
        "/api/v1/payments/submit-proof",
        {"payment_reference": "UTR-UNIQUE-123"},
        format="multipart",
    )
    assert first.status_code == 201

    duplicate = as_user(leader2).post(
        "/api/v1/payments/submit-proof",
        {"payment_reference": "utr-unique-123"},
        format="multipart",
    )
    assert duplicate.status_code == 409


def test_rejected_proof_can_be_resubmitted():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    team = make_team(event, leader=leader)
    make_payment(
        event,
        team,
        leader,
        status=MemberPayment.Status.REJECTED,
        rejection_reason="Blurry screenshot",
    )

    response = as_user(leader).get("/api/v1/payments/me")

    assert response.status_code == 200
    assert data(response)["active_status"] == "NOT_SUBMITTED"
    assert data(response)["can_resubmit"] is True


def test_pair_proof_is_copied_and_admin_approval_verifies_both_rows():
    event, team, leader, member, leader_row, member_row = pair_team_with_rows()

    submit = as_user(leader).post(
        "/api/v1/payments/submit-proof",
        {"proof_image": proof_upload()},
        format="multipart",
    )
    assert submit.status_code == 201
    leader_row.refresh_from_db()
    member_row.refresh_from_db()
    assert leader_row.payment_type == PaymentConfig.PaymentType.PAIR_TOTAL
    assert member_row.payment_type == PaymentConfig.PaymentType.JOINER
    assert leader_row.status == MemberPayment.Status.SUBMITTED
    assert member_row.status == MemberPayment.Status.SUBMITTED
    assert leader_row.proof_path == member_row.proof_path
    assert member_row.proof_owner_id == leader.pk
    assert member_row.proof_amount_paise == 10000

    approve = as_user(make_admin()).post(
        f"/api/v1/admin/payments/{leader_row.pk}/approve", {}, format="json"
    )
    assert approve.status_code == 200
    leader_row.refresh_from_db()
    member_row.refresh_from_db()
    assert leader_row.status == MemberPayment.Status.VERIFIED
    assert member_row.status == MemberPayment.Status.VERIFIED

    for user in (leader, member):
        ticket = as_user(user).get("/api/v1/payments/me/ticket")
        assert ticket.status_code == 200
        assert data(ticket)["status"] == "VERIFIED"
        assert data(ticket)["team_id"] == str(team.pk)


def test_rejected_pair_proof_can_be_resubmitted_and_retained():
    event, team, leader, member, leader_row, member_row = pair_team_with_rows()
    admin = as_user(make_admin())

    as_user(leader).post(
        "/api/v1/payments/submit-proof",
        {"proof_image": proof_upload()},
        format="multipart",
    )
    reject = admin.post(
        f"/api/v1/admin/payments/{leader_row.pk}/reject",
        {"reason": "Blurry screenshot"},
        format="json",
    )
    assert reject.status_code == 200
    leader_row.refresh_from_db()
    member_row.refresh_from_db()
    assert leader_row.status == MemberPayment.Status.REJECTED
    assert member_row.status == MemberPayment.Status.REJECTED
    assert leader_row.rejection_reason == "Blurry screenshot"

    resubmit = as_user(leader).post(
        "/api/v1/payments/submit-proof",
        {"proof_image": proof_upload()},
        format="multipart",
    )
    assert resubmit.status_code == 201

    active_rows = MemberPayment.objects.filter(team=team).exclude(
        status=MemberPayment.Status.REJECTED
    )
    assert active_rows.count() == 2
    assert {row.user_id for row in active_rows} == {leader.pk, member.pk}
    assert {row.status for row in active_rows} == {MemberPayment.Status.SUBMITTED}
    assert MemberPayment.objects.filter(
        team=team, status=MemberPayment.Status.REJECTED
    ).count() == 2


def test_non_image_upload_is_rejected():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    team = make_team(event, leader=leader)
    make_payment(event, team, leader)
    upload = SimpleUploadedFile("notes.txt", b"not an image", content_type="text/plain")

    response = as_user(leader).post(
        "/api/v1/payments/submit-proof", {"proof_image": upload}, format="multipart"
    )

    assert response.status_code == 400
    assert "proof_image" in error(response)["details"]


def test_payment_proof_download_is_admin_only():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    team = make_team(event, leader=leader)
    stored_name = proof_storage().save("proof.png", ContentFile(b"private-image"))
    payment = make_payment(
        event,
        team,
        leader,
        status=MemberPayment.Status.SUBMITTED,
        proof_path=f"{PROOF_FOLDER}/{stored_name}",
    )

    denied = as_user(leader).get(f"/api/v1/admin/payments/{payment.pk}/proof")
    assert denied.status_code == 403

    allowed = as_user(make_admin()).get(f"/api/v1/admin/payments/{payment.pk}/proof")
    assert allowed.status_code == 200
    assert b"".join(allowed.streaming_content) == b"private-image"


def test_admin_payment_list_exposes_safe_participant_and_team_fields():
    event = make_event()
    make_payment_configs(event)
    leader = make_user(full_name="Aarav Sharma", email="aarav@example.com", usn="4AL25CS001")
    team = make_team(event, leader=leader, name="Logic Warriors", institution="AIET")
    make_payment(event, team, leader, status=MemberPayment.Status.SUBMITTED, payment_reference="UPI-XYZ")

    response = as_user(make_admin()).get("/api/v1/admin/payments")

    assert response.status_code == 200
    body = data(response)
    assert body["count"] == 1
    row = body["results"][0]
    # safe admin-review identity fields are exposed
    assert row["participant_name"] == "Aarav Sharma"
    assert row["participant_email"] == "aarav@example.com"
    assert row["participant_usn"] == "4AL25CS001"
    assert row["team_name"] == "Logic Warriors"
    assert row["team_institution"] == "AIET"
    assert row["payment_reference"] == "UPI-XYZ"
    assert row["status"] == MemberPayment.Status.SUBMITTED
    # no secrets / internal file paths / unnecessary fields
    assert "password" not in row
    assert "password_hash" not in row
    assert "proof_path" not in row


def test_admin_payment_list_filters_by_payment_type_and_search():
    event = make_event()
    make_payment_configs(event)
    leader = make_user(full_name="Aarav Sharma")
    team = make_team(event, leader=leader, name="Logic Warriors")
    make_payment(event, team, leader, payment_type=PaymentConfig.PaymentType.SOLO, payment_reference="AAA")
    make_payment(event, team, leader, payment_type=PaymentConfig.PaymentType.PAIR_TOTAL, payment_reference="BBB")
    admin = as_user(make_admin())

    by_type = admin.get("/api/v1/admin/payments", {"payment_type": "SOLO"})
    assert by_type.json()["data"]["count"] == 1
    assert by_type.json()["data"]["results"][0]["payment_type"] == "SOLO"

    by_search = admin.get("/api/v1/admin/payments", {"search": "Logic"})
    assert by_search.json()["data"]["count"] >= 1
    assert any(r["team_name"] == "Logic Warriors" for r in by_search.json()["data"]["results"])

    by_status = admin.get("/api/v1/admin/payments", {"status": MemberPayment.Status.SUBMITTED})
    assert by_status.status_code == 200


def test_joiner_can_submit_own_joiner_proof_after_leader_accepts():
    event = make_event()
    make_payment_configs(event)
    leader = make_user()
    joiner = make_user()

    team_res = as_user(leader).post(
        "/api/v1/teams",
        {
            "event_id": str(event.pk),
            "name": "Solo Founders",
            "institution": "AIET",
            "team_size": 1,
        },
        format="json",
    )
    assert team_res.status_code == 201

    leader_submit = as_user(leader).post(
        "/api/v1/payments/submit-proof",
        {"proof_image": proof_upload(), "payment_reference": "LEAD-123"},
        format="multipart",
    )
    assert leader_submit.status_code == 201

    req_res = as_user(joiner).post(
        "/api/v1/teams/join-requests",
        {"team_name": "Solo Founders", "event_id": str(event.pk)},
        format="json",
    )
    assert req_res.status_code == 201

    accept_res = as_user(leader).patch(
        f"/api/v1/teams/join-requests/{data(req_res)['id']}/review",
        {"status": "ACCEPTED"},
        format="json",
    )
    assert accept_res.status_code == 200

    joiner_submit = as_user(joiner).post(
        "/api/v1/payments/submit-proof",
        {"proof_image": proof_upload(), "payment_reference": "JOIN-456"},
        format="multipart",
    )
    assert joiner_submit.status_code == 201
    assert data(joiner_submit)["payment_type"] == PaymentConfig.PaymentType.JOINER
    assert data(joiner_submit)["status"] == MemberPayment.Status.SUBMITTED

    admin = as_user(make_admin())
    leader_row = MemberPayment.objects.get(user=leader)
    joiner_row = MemberPayment.objects.get(user=joiner)
    assert admin.post(f"/api/v1/admin/payments/{leader_row.pk}/approve", {}, format="json").status_code == 200
    assert admin.post(f"/api/v1/admin/payments/{joiner_row.pk}/approve", {}, format="json").status_code == 200

    ticket = as_user(joiner).get("/api/v1/payments/me/ticket")
    assert ticket.status_code == 200
    assert data(ticket)["status"] == "VERIFIED"

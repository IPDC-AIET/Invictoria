"""Auth flow tests for the canonical users/admins identity split."""

import uuid

import pytest
from django.apps import apps
from rest_framework.test import APIClient

from apps.users.admin_models import Admin
from apps.users.models import User

pytestmark = pytest.mark.django_db

PASSWORD = "Str0ng-Passphrase!42"


def data(response):
    return response.json()["data"]


def error(response):
    return response.json()["error"]


def register_payload(**overrides):
    suffix = uuid.uuid4().hex[:8]
    payload = {
        "email": f"new-{suffix}@example.com",
        "password": PASSWORD,
        "full_name": "New Participant",
        "usn": f"USN-{suffix}".upper()[:20],
        "department": "ECE",
        "contact_number": "9876543210",
    }
    payload.update(overrides)
    return payload


def test_register_creates_user_with_user_role():
    client = APIClient()
    response = client.post("/api/v1/auth/register", register_payload(), format="json")

    assert response.status_code == 201
    assert data(response)["role"] == User.Role.USER
    assert "password" not in data(response)
    assert User.objects.filter(email=data(response)["email"]).exists()


def test_register_rejects_role_escalation():
    client = APIClient()
    response = client.post(
        "/api/v1/auth/register",
        register_payload(role="ADMIN"),
        format="json",
    )

    assert response.status_code == 201
    assert data(response)["role"] == User.Role.USER


def test_register_rejects_weak_password():
    client = APIClient()
    response = client.post(
        "/api/v1/auth/register", register_payload(password="123"), format="json"
    )

    assert response.status_code == 400
    assert error(response)["code"] == "VALIDATION_ERROR"


def test_user_login_refresh_me_and_logout():
    user = User.objects.create_user(
        email="login@example.com",
        password=PASSWORD,
        full_name="Login User",
        usn="USN-LOGIN",
        department="CSE",
        contact_number="9876543210",
        role=User.Role.PARTICIPANT,
    )
    client = APIClient()

    login = client.post(
        "/api/v1/auth/login",
        {"email": "LOGIN@example.com", "password": PASSWORD},
        format="json",
    )
    assert login.status_code == 200
    tokens = data(login)
    assert tokens["token_type"] == "Bearer"
    assert tokens["user"]["id"] == str(user.pk)

    me = client.get(
        "/api/v1/auth/me", HTTP_AUTHORIZATION=f"Bearer {tokens['access']}"
    )
    assert me.status_code == 200
    assert data(me)["email"] == "login@example.com"

    refreshed = client.post(
        "/api/v1/auth/token/refresh", {"refresh": tokens["refresh"]}, format="json"
    )
    assert refreshed.status_code == 200
    assert data(refreshed)["access"]

    logout = client.post(
        "/api/v1/auth/logout", {"refresh": tokens["refresh"]}, format="json"
    )
    assert logout.status_code == 204
    assert logout.content == b""

    after_logout = client.post(
        "/api/v1/auth/token/refresh", {"refresh": tokens["refresh"]}, format="json"
    )
    if apps.is_installed("rest_framework_simplejwt.token_blacklist"):
        assert after_logout.status_code == 401
    else:
        assert after_logout.status_code == 200


def test_admin_login_and_refresh_resolve_from_admins_table():
    admin = Admin.objects.create_admin(
        email="admin@example.com", password=PASSWORD, full_name="Head Admin"
    )
    client = APIClient()

    login = client.post(
        "/api/v1/admin/auth/login",
        {"email": "ADMIN@example.com", "password": PASSWORD},
        format="json",
    )
    assert login.status_code == 200
    tokens = data(login)
    assert tokens["user"]["id"] == str(admin.pk)
    assert tokens["user"]["role"] == Admin.Role.ADMIN

    me = client.get(
        "/api/v1/auth/me", HTTP_AUTHORIZATION=f"Bearer {tokens['access']}"
    )
    assert me.status_code == 200
    assert data(me)["email"] == "admin@example.com"

    refreshed = client.post(
        "/api/v1/auth/token/refresh", {"refresh": tokens["refresh"]}, format="json"
    )
    assert refreshed.status_code == 200
    assert data(refreshed)["access"]


def test_invalid_login_returns_401():
    client = APIClient()
    response = client.post(
        "/api/v1/auth/login",
        {"email": "nobody@example.com", "password": "wrong-password"},
        format="json",
    )

    assert response.status_code == 401
    assert error(response)["code"] == "UNAUTHORIZED"


def test_me_requires_authentication():
    response = APIClient().get("/api/v1/auth/me")
    assert response.status_code == 401


def test_user_can_edit_profile_details_only_once():
    other = User.objects.create_user(
        email="other@example.com",
        password=PASSWORD,
        full_name="Other Student",
        usn="USN-TAKEN",
        department="ECE",
        contact_number="9999999999",
        role=User.Role.USER,
    )
    user = User.objects.create_user(
        email="editme@example.com",
        password=PASSWORD,
        full_name="Original Name",
        usn="USN-EDIT1",
        department="CSW",
        contact_number="8793746838",
        role=User.Role.USER,
    )
    assert other.pk != user.pk

    client = APIClient()
    login = client.post(
        "/api/v1/auth/login",
        {"email": "editme@example.com", "password": PASSWORD},
        format="json",
    )
    assert login.status_code == 200
    assert data(login)["user"]["profile_edited"] is False
    auth_header = f"Bearer {data(login)['access']}"

    # Unchanged values or duplicate USN should fail without burning the 1-time edit
    unchanged = client.patch(
        "/api/v1/auth/me",
        {"department": "CSW"},
        format="json",
        HTTP_AUTHORIZATION=auth_header,
    )
    assert unchanged.status_code == 400

    duplicate_usn = client.patch(
        "/api/v1/auth/me",
        {"usn": "usn-taken"},
        format="json",
        HTTP_AUTHORIZATION=auth_header,
    )
    assert duplicate_usn.status_code == 400

    # First valid edit succeeds and locks further edits
    first_edit = client.patch(
        "/api/v1/auth/me",
        {
            "full_name": "Updated Student",
            "usn": "4al23cs114",
            "department": "CSE",
            "contact_number": "9876543210",
        },
        format="json",
        HTTP_AUTHORIZATION=auth_header,
    )
    assert first_edit.status_code == 200
    updated = data(first_edit)
    assert updated["full_name"] == "Updated Student"
    assert updated["usn"] == "4AL23CS114"
    assert updated["department"] == "CSE"
    assert updated["contact_number"] == "9876543210"
    assert updated["profile_edited"] is True

    # Second edit is blocked
    second_edit = client.patch(
        "/api/v1/auth/me",
        {"department": "ISE"},
        format="json",
        HTTP_AUTHORIZATION=auth_header,
    )
    assert second_edit.status_code == 409
    assert error(second_edit)["code"] == "CONFLICT"

    user.refresh_from_db()
    assert user.department == "CSE"

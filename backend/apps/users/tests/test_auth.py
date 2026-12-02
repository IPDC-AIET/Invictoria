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
        register_payload(role="SUPER_ADMIN"),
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
        email="admin@example.com",
        password=PASSWORD,
        full_name="Head Admin",
        role=Admin.Role.SUPER_ADMIN,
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
    assert tokens["user"]["role"] == Admin.Role.SUPER_ADMIN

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


def test_admin_login_accepts_both_admin_roles_and_rejects_inactive_or_unknown():
    admin = Admin(email="legacy@example.com", full_name="Legacy", role="ADMIN", is_active=True)
    admin.set_password(PASSWORD)
    admin.save()

    super_admin = Admin.objects.create_admin(
        email="login-sa@example.com",
        password=PASSWORD,
        full_name="Super Admin",
        role=Admin.Role.SUPER_ADMIN,
    )

    inactive_admin = Admin.objects.create_admin(
        email="inactive-admin@example.com",
        password=PASSWORD,
        full_name="Inactive Admin",
        role=Admin.Role.ADMIN,
        is_active=False,
    )
    unknown_role = Admin(
        email="unknown-role@example.com",
        full_name="Unknown Role",
        role="OWNER",
        is_active=True,
    )
    unknown_role.set_password(PASSWORD)
    unknown_role.save()

    client = APIClient()
    for account, expected_role in (
        (admin, Admin.Role.ADMIN),
        (super_admin, Admin.Role.SUPER_ADMIN),
    ):
        response = client.post(
            "/api/v1/admin/auth/login",
            {"email": account.email, "password": PASSWORD},
            format="json",
        )
        assert response.status_code == 200
        assert data(response)["user"]["role"] == expected_role
        assert data(response)["user"]["id"] == str(account.pk)

    for account in (inactive_admin, unknown_role):
        response = client.post(
            "/api/v1/admin/auth/login",
            {"email": account.email, "password": PASSWORD},
            format="json",
        )
        assert response.status_code == 401
        assert error(response)["code"] == "UNAUTHORIZED"


def test_admin_refresh_and_jwt_auth_accept_both_roles_and_reject_changes_or_inactive():
    from apps.users.serializers import AdminLoginSerializer

    admin = Admin(email="legacy2@example.com", full_name="Legacy", role=Admin.Role.ADMIN)
    admin.set_password(PASSWORD)
    admin.save()

    super_admin = Admin.objects.create_admin(
        email="sa@example.com",
        password=PASSWORD,
        full_name="Super Admin",
        role=Admin.Role.SUPER_ADMIN,
    )

    client = APIClient()
    admin_refresh = AdminLoginSerializer.get_token(admin)
    super_refresh = AdminLoginSerializer.get_token(super_admin)

    # Both administrator roles keep access to refresh, identity, and admin APIs.
    for refresh in (admin_refresh, super_refresh):
        assert (
            client.post(
                "/api/v1/auth/token/refresh",
                {"refresh": str(refresh)},
                format="json",
            ).status_code
            == 200
        )
        assert (
            client.get(
                "/api/v1/auth/me",
                HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}",
            ).status_code
            == 200
        )
        assert (
            client.get(
                "/api/v1/admin/dashboard/summary",
                HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}",
            ).status_code
            == 200
        )

    # Role changes invalidate existing tokens even between valid administrator roles.
    Admin.objects.filter(pk=super_admin.pk).update(role=Admin.Role.ADMIN)
    assert (
        client.post(
            "/api/v1/auth/token/refresh",
            {"refresh": str(super_refresh)},
            format="json",
        ).status_code
        == 401
    )
    assert (
        client.get(
            "/api/v1/auth/me",
            HTTP_AUTHORIZATION=f"Bearer {super_refresh.access_token}",
        ).status_code
        == 401
    )
    assert (
        client.get(
            "/api/v1/admin/dashboard/summary",
            HTTP_AUTHORIZATION=f"Bearer {super_refresh.access_token}",
        ).status_code
        == 401
    )

    Admin.objects.filter(pk=admin.pk).update(role=Admin.Role.SUPER_ADMIN)
    assert (
        client.post(
            "/api/v1/auth/token/refresh",
            {"refresh": str(admin_refresh)},
            format="json",
        ).status_code
        == 401
    )

    # Inactive administrators lose both refresh and access-token access.
    Admin.objects.filter(pk=super_admin.pk).update(
        role=Admin.Role.SUPER_ADMIN, is_active=False
    )
    assert (
        client.post(
            "/api/v1/auth/token/refresh",
            {"refresh": str(super_refresh)},
            format="json",
        ).status_code
        == 401
    )
    assert (
        client.get(
            "/api/v1/auth/me",
            HTTP_AUTHORIZATION=f"Bearer {super_refresh.access_token}",
        ).status_code
        == 401
    )


def test_admin_manager_accepts_both_roles_and_create_superuser_requires_super_admin():
    admin = Admin.objects.create_admin(
        email="created-admin@example.com", password=PASSWORD, role=Admin.Role.ADMIN
    )
    assert admin.role == Admin.Role.ADMIN

    default_admin = Admin.objects.create_admin(
        email="created-default@example.com", password=PASSWORD
    )
    assert default_admin.role == Admin.Role.ADMIN

    super_admin = Admin.objects.create_admin(
        email="created-super@example.com", password=PASSWORD, role=Admin.Role.SUPER_ADMIN
    )
    assert super_admin.role == Admin.Role.SUPER_ADMIN

    with pytest.raises(ValueError, match="ADMIN or SUPER_ADMIN"):
        Admin.objects.create_admin(email="bad1@example.com", password=PASSWORD, role="OWNER")

    with pytest.raises(ValueError, match="SUPER_ADMIN"):
        Admin.objects.create_superuser(email="bad2@example.com", password=PASSWORD, role="ADMIN")


def test_normal_user_participant_and_volunteer_auth_preserved():
    from django.core.cache import cache

    client = APIClient()
    for idx, role in enumerate((User.Role.USER, User.Role.PARTICIPANT, User.Role.VOLUNTEER)):
        cache.clear()
        user = User.objects.create_user(
            email=f"role-{idx}@example.com",
            password=PASSWORD,
            full_name=f"Role {role}",
            usn=f"USN-ROLE-{idx}",
            department="CSE",
            contact_number="9876543210",
            role=role,
        )
        login_res = client.post(
            "/api/v1/auth/login",
            {"email": user.email, "password": PASSWORD},
            format="json",
        )
        assert login_res.status_code == 200
        tokens = data(login_res)
        assert tokens["user"]["role"] == role

        me_res = client.get(
            "/api/v1/auth/me",
            HTTP_AUTHORIZATION=f"Bearer {tokens['access']}",
        )
        assert me_res.status_code == 200
        assert data(me_res)["role"] == role

        refresh_res = client.post(
            "/api/v1/auth/token/refresh",
            {"refresh": tokens["refresh"]},
            format="json",
        )
        assert refresh_res.status_code == 200
        assert data(refresh_res)["access"]

        admin_res = client.get(
            "/api/v1/admin/dashboard/summary",
            HTTP_AUTHORIZATION=f"Bearer {tokens['access']}",
        )
        assert admin_res.status_code == 403


def test_provisioned_teammate_can_claim_account_with_matching_email_and_usn():
    from tests.factories import make_event, make_payment_configs, make_user

    event = make_event()
    make_payment_configs(event)
    leader = make_user()

    leader_client = APIClient()
    leader_client.force_authenticate(user=leader)
    team_res = leader_client.post(
        "/api/v1/teams",
        {
            "event_id": str(event.pk),
            "name": "Claim Squad",
            "institution": "AIET",
            "team_size": 2,
            "member_email": "teammate.claim@example.com",
            "member_usn": "4AL23CS114",
        },
        format="json",
    )
    assert team_res.status_code == 201

    client = APIClient()
    # Wrong USN cannot hijack the provisioned account
    bad_claim = client.post(
        "/api/v1/auth/register",
        register_payload(
            email="teammate.claim@example.com",
            usn="4AL23CS999",
        ),
        format="json",
    )
    assert bad_claim.status_code == 400

    # Matching email + USN claims the account and keeps PARTICIPANT role
    claim = client.post(
        "/api/v1/auth/register",
        register_payload(
            email="teammate.claim@example.com",
            usn="4AL23CS114",
            full_name="Teammate Real Name",
        ),
        format="json",
    )
    assert claim.status_code == 201
    assert data(claim)["role"] == User.Role.PARTICIPANT

    login_res = client.post(
        "/api/v1/auth/login",
        {"email": "teammate.claim@example.com", "password": PASSWORD},
        format="json",
    )
    assert login_res.status_code == 200
    assert data(login_res)["user"]["team_id"] == data(team_res)["id"]

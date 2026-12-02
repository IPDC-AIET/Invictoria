"""Administrator roles: ADMIN and SUPER_ADMIN are both valid administrators."""

from types import SimpleNamespace

import pytest
from rest_framework.test import APIClient

from apps.common.permissions import IsAdmin, IsSuperAdmin, is_admin, is_super_admin
from apps.users.admin_models import Admin

pytestmark = pytest.mark.django_db


def test_admin_role_choices_include_both_administrator_roles():
    assert ("ADMIN", "Admin") in Admin.Role.choices
    assert ("SUPER_ADMIN", "Super Admin") in Admin.Role.choices


def test_admin_allowed_for_both_administrator_roles():
    for role in ("ADMIN", "SUPER_ADMIN"):
        a = Admin(email=f"{role.lower()}@invictoria.demo", role=role, is_active=True)
        assert is_admin(a) is True
        assert IsAdmin().has_permission(SimpleNamespace(user=a), None) is True

    admin = Admin(email="admin@invictoria.demo", role="ADMIN", is_active=True)
    assert is_super_admin(admin) is False
    assert IsSuperAdmin().has_permission(SimpleNamespace(user=admin), None) is False

    super_admin = Admin(
        email="superadmin@invictoria.demo", role="SUPER_ADMIN", is_active=True
    )
    assert is_super_admin(super_admin) is True
    assert IsSuperAdmin().has_permission(SimpleNamespace(user=super_admin), None) is True


def test_unknown_admin_role_rejected():
    a = Admin(email="x@example.com", role="OWNER", is_active=True)
    assert is_admin(a) is False
    assert is_super_admin(a) is False
    assert IsAdmin().has_permission(SimpleNamespace(user=a), None) is False
    assert IsSuperAdmin().has_permission(SimpleNamespace(user=a), None) is False


def test_normal_users_rejected():
    for role in ("USER", "PARTICIPANT", "VOLUNTEER"):
        u = SimpleNamespace(role=role, is_authenticated=True, is_active=True)
        assert is_admin(u) is False
        assert is_super_admin(u) is False
        assert IsSuperAdmin().has_permission(SimpleNamespace(user=u), None) is False


def test_inactive_admin_rejected():
    for role in ("ADMIN", "SUPER_ADMIN"):
        a = Admin(email=f"inactive-{role.lower()}@invictoria.demo", role=role, is_active=False)
        assert is_admin(a) is False
        assert is_super_admin(a) is False


def test_unauthenticated_rejected():
    a = SimpleNamespace(role="SUPER_ADMIN", is_authenticated=False, is_active=True)
    assert is_admin(a) is False
    assert is_super_admin(a) is False


def test_admin_account_creation_endpoint_removed():
    # no `/api/v1/admin/admins` route remains
    resp = APIClient().get("/api/v1/admin/admins")
    assert resp.status_code in (401, 404)


def test_all_admin_endpoints_allow_admin_and_super_admin():
    client = APIClient()

    for role in ("ADMIN", "SUPER_ADMIN"):
        admin = Admin(email=f"access-{role.lower()}@example.com", role=role, is_active=True)
        admin.set_password("StrongPass123!")
        admin.save()
        client.force_authenticate(user=admin)

        for url in (
            "/api/v1/admin/dashboard/summary",
            "/api/v1/admin/dashboard/activity",
            "/api/v1/admin/users",
            "/api/v1/admin/teams",
            "/api/v1/admin/participants",
            "/api/v1/admin/payments",
            "/api/v1/admin/announcements",
            "/api/v1/admin/events",
            "/api/v1/admin/scores",
        ):
            assert client.get(url).status_code not in (401, 403), (role, url)

        client.force_authenticate(user=None)

    assert APIClient().get("/api/v1/admin/dashboard/summary").status_code == 401

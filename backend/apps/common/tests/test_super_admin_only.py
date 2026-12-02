"""PHASE 2: SUPER_ADMIN is the sole privileged administrator role."""

from types import SimpleNamespace

import pytest
from rest_framework.permissions import IsAuthenticated

from apps.common.permissions import IsAdmin, IsSuperAdmin, is_admin, is_super_admin
from apps.users.admin_models import Admin

pytestmark = pytest.mark.django_db


def _actor(role, *, is_authenticated=True, is_active=True, admin=False):
    return SimpleNamespace(role=role, is_authenticated=is_authenticated, is_active=is_active, **({"__class__": Admin} if False else {}))


def test_super_admin_role_is_only_choice_on_model():
    assert Admin.Role.choices == [("SUPER_ADMIN", "Super Admin")]
    assert not hasattr(Admin.Role, "ADMIN")


def test_super_admin_allowed():
    a = Admin(email="superadmin@invictoria.demo", role="SUPER_ADMIN", is_active=True)
    assert is_admin(a) is True
    assert is_super_admin(a) is True


def test_legacy_admin_role_rejected():
    a = Admin(email="x@example.com", role="ADMIN", is_active=True)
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
    a = Admin(email="superadmin@invictoria.demo", role="SUPER_ADMIN", is_active=False)
    assert is_admin(a) is False
    assert is_super_admin(a) is False


def test_unauthenticated_rejected():
    a = SimpleNamespace(role="SUPER_ADMIN", is_authenticated=False, is_active=True)
    assert is_admin(a) is False
    assert is_super_admin(a) is False


def test_admin_account_creation_endpoint_removed():
    from rest_framework.test import APIClient
    # no `/api/v1/admin/admins` route remains
    resp = APIClient().get("/api/v1/admin/admins")
    assert resp.status_code in (401, 404)


def test_all_admin_endpoints_enforce_super_admin_over_legacy_admin():
    from rest_framework.test import APIClient

    legacy_admin = Admin(email="legacy-ep@example.com", role="ADMIN", is_active=True)
    legacy_admin.set_password("StrongPass123!")
    legacy_admin.save()

    client = APIClient()
    client.force_authenticate(user=legacy_admin)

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
        assert client.get(url).status_code == 403, url

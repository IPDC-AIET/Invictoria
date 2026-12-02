"""Tests for the production administrator bootstrap command."""

import pytest
from django.core.management import call_command
from django.core.management.base import CommandError

from apps.users.admin_models import Admin

pytestmark = pytest.mark.django_db

PASSWORD = "Str0ng-Passphrase!42"
BOOTSTRAP_EMAIL = "bootstrap@example.com"


def clear_admin_env(monkeypatch):
    for name in (
        "DJANGO_SUPERUSER_EMAIL",
        "DJANGO_SUPERUSER_PASSWORD",
        "DJANGO_SUPERUSER_FULL_NAME",
        "DJANGO_SUPERUSER_ROLE",
    ):
        monkeypatch.delenv(name, raising=False)


def test_ensure_admin_is_noop_without_env(monkeypatch, capsys):
    clear_admin_env(monkeypatch)

    call_command("ensure_admin")

    assert Admin.objects.count() == 0
    assert "skipping" in capsys.readouterr().out


def test_ensure_admin_creates_super_admin(monkeypatch):
    clear_admin_env(monkeypatch)
    monkeypatch.setenv("DJANGO_SUPERUSER_EMAIL", "Bootstrap@Example.com")
    monkeypatch.setenv("DJANGO_SUPERUSER_PASSWORD", PASSWORD)

    call_command("ensure_admin")

    admin = Admin.objects.get(email=BOOTSTRAP_EMAIL)
    assert admin.role == Admin.Role.SUPER_ADMIN
    assert admin.full_name == "Administrator"
    assert admin.is_active
    assert admin.check_password(PASSWORD)


def test_ensure_admin_honours_admin_role(monkeypatch):
    clear_admin_env(monkeypatch)
    monkeypatch.setenv("DJANGO_SUPERUSER_EMAIL", BOOTSTRAP_EMAIL)
    monkeypatch.setenv("DJANGO_SUPERUSER_PASSWORD", PASSWORD)
    monkeypatch.setenv("DJANGO_SUPERUSER_ROLE", "ADMIN")
    monkeypatch.setenv("DJANGO_SUPERUSER_FULL_NAME", "Event Admin")

    call_command("ensure_admin")

    admin = Admin.objects.get(email=BOOTSTRAP_EMAIL)
    assert admin.role == Admin.Role.ADMIN
    assert admin.full_name == "Event Admin"


def test_ensure_admin_is_idempotent_and_keeps_existing_password(monkeypatch):
    clear_admin_env(monkeypatch)
    existing = Admin.objects.create_admin(
        email=BOOTSTRAP_EMAIL,
        password=PASSWORD,
        full_name="Existing Admin",
        role=Admin.Role.SUPER_ADMIN,
    )
    monkeypatch.setenv("DJANGO_SUPERUSER_EMAIL", BOOTSTRAP_EMAIL)
    monkeypatch.setenv("DJANGO_SUPERUSER_PASSWORD", "Different-Passphrase!99")

    call_command("ensure_admin")

    existing.refresh_from_db()
    assert Admin.objects.count() == 1
    assert existing.full_name == "Existing Admin"
    assert existing.check_password(PASSWORD)
    assert not existing.check_password("Different-Passphrase!99")


def test_ensure_admin_rejects_partial_config(monkeypatch):
    clear_admin_env(monkeypatch)
    monkeypatch.setenv("DJANGO_SUPERUSER_EMAIL", BOOTSTRAP_EMAIL)

    with pytest.raises(CommandError):
        call_command("ensure_admin")


def test_ensure_admin_rejects_short_password(monkeypatch):
    clear_admin_env(monkeypatch)
    monkeypatch.setenv("DJANGO_SUPERUSER_EMAIL", BOOTSTRAP_EMAIL)
    monkeypatch.setenv("DJANGO_SUPERUSER_PASSWORD", "short")

    with pytest.raises(CommandError):
        call_command("ensure_admin")


def test_ensure_admin_rejects_invalid_role(monkeypatch):
    clear_admin_env(monkeypatch)
    monkeypatch.setenv("DJANGO_SUPERUSER_EMAIL", BOOTSTRAP_EMAIL)
    monkeypatch.setenv("DJANGO_SUPERUSER_PASSWORD", PASSWORD)
    monkeypatch.setenv("DJANGO_SUPERUSER_ROLE", "OWNER")

    with pytest.raises(CommandError):
        call_command("ensure_admin")

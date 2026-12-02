"""Idempotently bootstrap a production administrator from environment variables.

Render runs this on every start (see ``render.yaml``). It is a no-op unless
both ``DJANGO_SUPERUSER_EMAIL`` and ``DJANGO_SUPERUSER_PASSWORD`` are set, so
local development and tests are unaffected.

The command never resets an existing account: if the email is already present
its password and role are left untouched. This lets the same environment
variables be reused safely across restarts and redeploys.
"""

import os

from django.core.management.base import BaseCommand, CommandError

from apps.users.admin_models import Admin

VALID_ROLES = {Admin.Role.ADMIN, Admin.Role.SUPER_ADMIN}


class Command(BaseCommand):
    help = "Create the bootstrap administrator if it does not already exist."

    def handle(self, *args, **options):
        email = (os.environ.get("DJANGO_SUPERUSER_EMAIL") or "").strip().lower()
        password = os.environ.get("DJANGO_SUPERUSER_PASSWORD") or ""

        if not email and not password:
            self.stdout.write(
                "ensure_admin: no bootstrap admin configured; skipping."
            )
            return

        if not email or not password:
            raise CommandError(
                "Set both DJANGO_SUPERUSER_EMAIL and DJANGO_SUPERUSER_PASSWORD, "
                "or neither."
            )

        if len(password) < 8:
            raise CommandError(
                "DJANGO_SUPERUSER_PASSWORD must be at least 8 characters long."
            )

        full_name = (
            os.environ.get("DJANGO_SUPERUSER_FULL_NAME") or "Administrator"
        ).strip()
        role = (
            os.environ.get("DJANGO_SUPERUSER_ROLE") or Admin.Role.SUPER_ADMIN
        ).strip().upper()

        if role not in VALID_ROLES:
            raise CommandError("DJANGO_SUPERUSER_ROLE must be ADMIN or SUPER_ADMIN.")

        existing = Admin.objects.filter(email__iexact=email).first()
        if existing:
            self.stdout.write(
                f"ensure_admin: {existing.email} already exists "
                f"({existing.role}); leaving it unchanged."
            )
            return

        Admin.objects.create_admin(
            email=email,
            password=password,
            full_name=full_name,
            role=role,
        )
        self.stdout.write(
            self.style.SUCCESS(f"ensure_admin: created {role} {email}.")
        )

"""Custom managers for the canonical identity tables."""

import uuid

from django.contrib.auth.base_user import BaseUserManager


class UserManager(BaseUserManager):
    use_in_migrations = False

    def create_user(
        self,
        email,
        password=None,
        full_name=None,
        usn=None,
        department=None,
        contact_number=None,
        role="USER",
        **extra_fields,
    ):
        if not email:
            raise ValueError("Email is required")
        if not full_name:
            full_name = email.split("@", 1)[0][:120]
        if not usn:
            usn = f"LEGACY-{uuid.uuid4().hex[:8]}"[:20]
        if not department:
            department = "UNKNOWN"
        if not contact_number:
            contact_number = "0000000000"

        email = self.normalize_email(email).strip().lower()
        usn = str(usn).strip().upper()
        user = self.model(
            email=email,
            full_name=full_name,
            usn=usn,
            department=department,
            contact_number=contact_number,
            role=role,
            **extra_fields,
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        """Compatibility helper; canonical admins live in the admins table."""
        extra_fields.setdefault("full_name", "Platform User")
        extra_fields.setdefault("usn", "ADMIN-0001")
        extra_fields.setdefault("department", "ADMIN")
        extra_fields.setdefault("contact_number", "0000000000")
        extra_fields.setdefault("role", "USER")
        return self.create_user(email, password, **extra_fields)


class AdminManager(BaseUserManager):
    use_in_migrations = False

    VALID_ADMIN_ROLES = {"ADMIN", "SUPER_ADMIN"}

    def create_admin(self, email, password=None, full_name=None, role="ADMIN", **extra_fields):
        if not email:
            raise ValueError("Email is required")
        if role not in self.VALID_ADMIN_ROLES:
            raise ValueError("ADMIN or SUPER_ADMIN is required for an administrator account.")
        email = self.normalize_email(email).strip().lower()
        admin = self.model(
            email=email,
            full_name=full_name or "",
            role=role,
            **extra_fields,
        )
        admin.set_password(password)
        admin.save(using=self._db)
        return admin

    def create_superuser(self, email, password=None, **extra_fields):
        role = extra_fields.pop("role", "SUPER_ADMIN")
        if role != "SUPER_ADMIN":
            raise ValueError("create_superuser always creates a SUPER_ADMIN account.")
        return self.create_admin(email, password, role="SUPER_ADMIN", **extra_fields)

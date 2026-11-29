"""Unmanaged mappings for the canonical Invictoria identity tables.

The database team owns the physical tables. Django only maps them.
"""

import uuid

from django.contrib.auth.base_user import AbstractBaseUser
from django.db import models

from .managers import UserManager

# The admin identity table is separate from users. It is imported here so
# Django registers the model under the users app label while using db_table
# "admins".
from .admin_models import Admin  # noqa: E402,F401  pylint: disable=wrong-import-position


class User(AbstractBaseUser):
    """Canonical participant/volunteer/spectator account."""

    class Role(models.TextChoices):
        USER = "USER", "User"
        PARTICIPANT = "PARTICIPANT", "Participant"
        VOLUNTEER = "VOLUNTEER", "Volunteer"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.CharField(max_length=255, unique=True)
    full_name = models.CharField(max_length=120)
    usn = models.CharField(max_length=20, unique=True)
    department = models.CharField(max_length=80)
    contact_number = models.CharField(max_length=15)
    password = models.CharField(max_length=255, db_column="password_hash")
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.USER)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # AbstractBaseUser supplies these, but the canonical table does not have
    # last_login. Django admin staff flags are not stored on the canonical
    # users table; authorization is driven by the role field instead.
    last_login = None

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name", "usn", "department", "contact_number"]

    objects = UserManager()

    class Meta:
        managed = False
        db_table = "users"
        ordering = ("email",)

    @property
    def is_staff(self):
        """Django admin convenience only; API authorization uses ``role``."""
        return False

    @property
    def is_superuser(self):
        return False

    def save(self, *args, **kwargs):
        if self.email:
            self.email = self.email.strip().lower()
        if self.usn:
            self.usn = self.usn.strip().upper()
        super().save(*args, **kwargs)

    def get_full_name(self):
        return self.full_name

    def get_short_name(self):
        return self.full_name.split(" ", 1)[0]

    @property
    def is_participant(self):
        return self.role == self.Role.PARTICIPANT

    @property
    def is_volunteer(self):
        return self.role == self.Role.VOLUNTEER

    def __str__(self):
        return self.email

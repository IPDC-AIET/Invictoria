"""Unmanaged mapping for the canonical admins table."""

import uuid

from django.contrib.auth.base_user import AbstractBaseUser
from django.db import models

from .managers import AdminManager


class Admin(AbstractBaseUser):
    """Admin/super-admin identity from the separate canonical ``admins`` table."""

    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Admin"
        SUPER_ADMIN = "SUPER_ADMIN", "Super Admin"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.CharField(max_length=255, unique=True)
    password = models.CharField(max_length=255, db_column="password_hash")
    full_name = models.CharField(max_length=120, blank=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.ADMIN)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    last_login = None

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = AdminManager()

    class Meta:
        managed = False
        db_table = "admins"
        ordering = ("email",)

    @property
    def is_staff(self):
        return True

    @property
    def is_superuser(self):
        return self.role == self.Role.SUPER_ADMIN

    def save(self, *args, **kwargs):
        if self.email:
            self.email = self.email.strip().lower()
        super().save(*args, **kwargs)

    def get_full_name(self):
        return self.full_name or self.email

    def get_short_name(self):
        return (self.full_name or self.email).split(" ", 1)[0]

    def __str__(self):
        return self.email

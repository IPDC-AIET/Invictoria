"""Unmanaged mappings for the documented, database-owned team tables.

Ownership is intentionally not modeled here: the current teams schema has no
user-to-team foreign key. Topic and admin relations are also left unmapped
until their application-side relationships are confirmed.
"""

from django.db import models
from django.db.models import Func
from django.db.models.functions import Now


class Team(models.Model):
    class ApprovalStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    id = models.UUIDField(
        primary_key=True,
        db_default=Func(function="gen_random_uuid"),
    )
    name = models.CharField(max_length=150, unique=True)
    institution = models.CharField(max_length=200)
    team_size = models.SmallIntegerField()
    approval_status = models.CharField(
        max_length=20,
        choices=ApprovalStatus.choices,
        db_default="PENDING",
    )
    # The FK targets the database-owned admins table; no Django Admin model
    # or User-to-Admin mapping is currently available.
    reviewed_by = models.UUIDField(null=True, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(db_default=Now())
    updated_at = models.DateTimeField(db_default=Now())

    class Meta:
        managed = False
        db_table = "teams"

    def __str__(self):
        return self.name


class TeamMember(models.Model):
    id = models.UUIDField(
        primary_key=True,
        db_default=Func(function="gen_random_uuid"),
    )
    team = models.ForeignKey(
        Team,
        db_column="team_id",
        related_name="members",
        on_delete=models.CASCADE,
    )
    name = models.CharField(max_length=120)
    email = models.EmailField(max_length=255)
    phone = models.CharField(max_length=20, null=True, blank=True)
    is_leader = models.BooleanField(db_default=False)
    created_at = models.DateTimeField(db_default=Now())

    class Meta:
        managed = False
        db_table = "team_members"
        unique_together = (("team", "email"),)

    def __str__(self):
        return f"{self.name} ({self.email})"

"""Unmanaged mappings for the canonical team tables.

The database owns these tables. Ownership is explicit through ``leader_id`` and
``member_2_id``; the legacy ``team_members`` table is intentionally not mapped.
"""

import uuid

from django.db import models

from apps.competition.models import Event
from apps.users.admin_models import Admin
from apps.users.models import User


class Team(models.Model):
    class ApprovalStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    event = models.ForeignKey(Event, db_column="event_id", on_delete=models.CASCADE, related_name="teams")
    name = models.CharField(max_length=150)
    institution = models.CharField(max_length=200)
    team_size = models.PositiveSmallIntegerField(default=1)
    leader = models.ForeignKey(
        User, db_column="leader_id", on_delete=models.RESTRICT, related_name="led_teams"
    )
    member_2 = models.ForeignKey(
        User,
        db_column="member_2_id",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="second_member_teams",
    )
    assigned_volunteer = models.ForeignKey(
        User,
        db_column="assigned_volunteer_id",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="assigned_teams",
    )
    approval_status = models.CharField(
        max_length=20, choices=ApprovalStatus.choices, default=ApprovalStatus.PENDING
    )
    reviewed_by = models.ForeignKey(
        Admin,
        db_column="reviewed_by",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reviewed_teams",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "teams"
        ordering = ("event_id", "name")

    def member_ids(self):
        return [self.leader_id] + ([self.member_2_id] if self.member_2_id else [])

    def __str__(self):
        return self.name


class TeamJoinRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        ACCEPTED = "ACCEPTED", "Accepted"
        REJECTED = "REJECTED", "Rejected"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    team = models.ForeignKey(Team, db_column="team_id", on_delete=models.CASCADE, related_name="join_requests")
    event = models.ForeignKey(
        Event, db_column="event_id", null=True, blank=True, on_delete=models.CASCADE
    )
    requester = models.ForeignKey(
        User, db_column="requester_id", on_delete=models.CASCADE, related_name="join_requests"
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    reviewed_by_user = models.ForeignKey(
        User,
        db_column="reviewed_by_user_id",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reviewed_join_requests",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "team_join_requests"
        ordering = ("-created_at",)

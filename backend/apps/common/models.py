"""Unmanaged mappings for canonical support tables.

These tables are owned by the database team. Django only reads and writes rows.
"""

import uuid

from django.db import models

from apps.users.admin_models import Admin
from apps.users.models import User


class Notification(models.Model):
    class Type(models.TextChoices):
        JOIN_REQUEST = "JOIN_REQUEST", "Join request"
        PAYMENT = "PAYMENT", "Payment"
        SCORE = "SCORE", "Score"
        CERTIFICATE = "CERTIFICATE", "Certificate"
        ANNOUNCEMENT = "ANNOUNCEMENT", "Announcement"
        SYSTEM = "SYSTEM", "System"
        ROLE_PROMOTION = "ROLE_PROMOTION", "Role promotion"
        VOLUNTEER_ASSIGNMENT = "VOLUNTEER_ASSIGNMENT", "Volunteer assignment"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        db_column="user_id",
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    event = models.ForeignKey(
        "competition.Event",
        db_column="event_id",
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    type = models.CharField(max_length=40, choices=Type.choices)
    title = models.CharField(max_length=180)
    body = models.TextField()
    related_id = models.UUIDField(null=True, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    # updated_at tracks when is_read was toggled (audit 12.1).
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "notifications"
        ordering = ("-created_at",)


class Certificate(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User, db_column="user_id", on_delete=models.RESTRICT, related_name="certificates"
    )
    event = models.ForeignKey(
        "competition.Event", db_column="event_id", on_delete=models.CASCADE
    )
    team = models.ForeignKey(
        "teams.Team", db_column="team_id", on_delete=models.RESTRICT
    )
    verification_code = models.CharField(max_length=64, unique=True)
    achievement_label = models.CharField(max_length=50, default="Participation")
    issued_at = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)
    # updated_at added for administrative correction trail (audit 12.2).
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "certificates"
        ordering = ("-issued_at",)


class AuditLog(models.Model):
    """Append-only audit trail.

    Migration 006 intentionally drops all FK constraints from this table so
    audit rows survive entity deletion. These fields are therefore declared as
    plain UUIDField / CharField rather than ForeignKey, which prevents Django
    from re-adding FK constraints if the table were ever recreated (audit 1.4).
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # Raw UUIDs -- no live FK constraints by design (audit 1.4).
    actor_user_id = models.UUIDField(null=True, blank=True)
    actor_admin_id = models.UUIDField(null=True, blank=True)
    # actor_source distinguishes Django-originated writes from DB-trigger writes (audit 11.4 / 15.6).
    actor_source = models.CharField(max_length=20, default="DJANGO")
    action = models.CharField(max_length=80)
    target_team_id = models.UUIDField(null=True, blank=True)
    target_user_id = models.UUIDField(null=True, blank=True)
    changes_json = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        managed = False
        db_table = "audit_logs"
        ordering = ("-created_at",)


class ChatbotFaq(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    question = models.CharField(max_length=255)
    answer = models.TextField()
    category = models.CharField(max_length=50, null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "chatbot_faqs"
        ordering = ("question",)

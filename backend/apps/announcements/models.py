"""Announcement mapping for the canonical admin/volunteer authorship model."""

import uuid

from django.db import models

from apps.competition.models import Event
from apps.users.admin_models import Admin
from apps.users.models import User


class Announcement(models.Model):
    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PUBLISHED = "PUBLISHED", "Published"

    class Audience(models.TextChoices):
        ALL = "ALL", "All participants"
        EVENT = "EVENT", "Event participants"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=180)
    body = models.TextField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    published_at = models.DateTimeField(null=True, blank=True)
    author_user = models.ForeignKey(
        User,
        db_column="author_user_id",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="authored_announcements",
    )
    author_admin = models.ForeignKey(
        Admin,
        db_column="author_admin_id",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="authored_announcements",
    )
    created_by = models.ForeignKey(
        Admin,
        db_column="created_by",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="created_announcements",
    )
    event = models.ForeignKey(
        Event,
        db_column="event_id",
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="announcements",
    )
    audience = models.CharField(max_length=20, choices=Audience.choices, default=Audience.ALL)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "announcements"
        ordering = ("-published_at", "-created_at")

    def __str__(self):
        return self.title

"""Unmanaged Django mappings for canonical competition tables."""

import uuid

from django.db import models
from django.utils import timezone

from apps.users.admin_models import Admin


class Event(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=180)
    description = models.TextField(null=True, blank=True)
    venue = models.CharField(max_length=200, null=True, blank=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    registration_closes_at = models.DateTimeField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)
    currency = models.CharField(max_length=3, default="INR")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "events"
        ordering = ("-starts_at", "-created_at")

    @property
    def registration_is_open(self):
        if self.is_completed:
            return False
        return self.registration_closes_at is None or timezone.now() <= self.registration_closes_at

    @property
    def is_current(self):
        if self.is_completed:
            return False
        now = timezone.now()
        if self.starts_at and now < self.starts_at:
            return False
        return self.ends_at is None or now <= self.ends_at

    def __str__(self):
        return self.title


class Topic(models.Model):
    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PUBLISHED = "PUBLISHED", "Published"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=180, unique=True)
    description = models.TextField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    created_by = models.ForeignKey(
        Admin,
        db_column="created_by",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="topics",
    )
    published_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "topics"
        ordering = ("title",)


class Round(models.Model):
    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PUBLISHED = "PUBLISHED", "Published"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    event = models.ForeignKey(Event, db_column="event_id", on_delete=models.CASCADE, related_name="rounds")
    topic = models.ForeignKey(
        Topic, db_column="topic_id", null=True, blank=True, on_delete=models.SET_NULL
    )
    name = models.CharField(max_length=120)
    sequence = models.PositiveSmallIntegerField()
    description = models.TextField(null=True, blank=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    published_at = models.DateTimeField(null=True, blank=True)
    is_scoring_open = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "rounds"
        ordering = ("event_id", "sequence")

    @property
    def has_started(self):
        return self.starts_at is not None and timezone.now() >= self.starts_at

    @property
    def has_ended(self):
        return self.ends_at is not None and timezone.now() > self.ends_at

    def __str__(self):
        return self.name


class RoundCriteria(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    round = models.ForeignKey(
        Round, db_column="round_id", on_delete=models.CASCADE, related_name="criteria"
    )
    criterion_key = models.CharField(max_length=80)
    label = models.CharField(max_length=120)
    max_score = models.DecimalField(max_digits=8, decimal_places=2)
    weight = models.DecimalField(max_digits=8, decimal_places=2, default=1)
    sort_order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "round_criteria"
        ordering = ("sort_order", "label")

    def __str__(self):
        return self.label


class Match(models.Model):
    class Status(models.TextChoices):
        SCHEDULED = "SCHEDULED", "Scheduled"
        LIVE = "LIVE", "Live"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    round = models.ForeignKey(
        Round, db_column="round_id", on_delete=models.CASCADE, related_name="matches"
    )
    team_a = models.ForeignKey(
        "teams.Team",
        db_column="team_a_id",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="matches_as_a",
    )
    team_b = models.ForeignKey(
        "teams.Team",
        db_column="team_b_id",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="matches_as_b",
    )
    scheduled_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.SCHEDULED)
    winner_team = models.ForeignKey(
        "teams.Team",
        db_column="winner_team_id",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="won_matches",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "matches"
        ordering = ("scheduled_at", "created_at")

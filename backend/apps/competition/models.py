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
        """Return True only when registration is demonstrably open.

        Mirrors the SQL invictoria_assert_registration_open logic (audit 4.2 / 12.5):
        - completed events are always closed.
        - if neither registration_closes_at nor starts_at is set, the window is
          not configured -- return False to match the DB trigger's behaviour
          instead of silently allowing API calls that the trigger will reject.
        - deadline = min(registration_closes_at, starts_at), preferring whichever
          is set when the other is NULL.
        """
        if self.is_completed:
            return False
        closes = self.registration_closes_at
        starts = self.starts_at
        if closes is None and starts is None:
            # Window not configured -- DB trigger would raise; return False here
            # so the API layer rejects early with a clean 400 instead of a 500.
            return False
        # Use the earlier of the two dates, falling back to whichever is set.
        if closes is None:
            deadline = starts
        elif starts is None:
            deadline = closes
        else:
            deadline = min(closes, starts)
        return timezone.now() < deadline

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
    # event_id was missing from this model; the SQL schema defines it as a nullable
    # FK to events(id) ON DELETE CASCADE (audit 1.1). NULL = global/legacy topic.
    event = models.ForeignKey(
        Event,
        db_column="event_id",
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="topics",
    )
    title = models.CharField(max_length=180)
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
        # Uniqueness is now (event_id, title) in the DB (audit 3.1).
        unique_together = [("event", "title")]

    def __str__(self):
        return self.title


class Round(models.Model):
    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PUBLISHED = "PUBLISHED", "Published"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    event = models.ForeignKey(Event, db_column="event_id", on_delete=models.CASCADE, related_name="rounds")
    # on_delete=SET_NULL now matches the DB ON DELETE SET NULL (audit 1.2 / 2.1).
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

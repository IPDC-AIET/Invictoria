"""Unmanaged mappings for scores and the privacy-safe leaderboard views."""

import uuid

from django.db import models

from apps.competition.models import Event, Round, RoundCriteria
from apps.teams.models import Team
from apps.users.admin_models import Admin
from apps.users.models import User


class Score(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    team = models.ForeignKey(Team, db_column="team_id", on_delete=models.CASCADE, related_name="scores")
    round = models.ForeignKey(Round, db_column="round_id", on_delete=models.CASCADE, related_name="scores")
    match = models.ForeignKey(
        "competition.Match", db_column="match_id", null=True, blank=True, on_delete=models.CASCADE
    )
    criterion = models.ForeignKey(
        RoundCriteria, db_column="criterion_id", on_delete=models.RESTRICT, related_name="scores"
    )
    points = models.DecimalField(max_digits=10, decimal_places=2)
    feedback = models.TextField(null=True, blank=True)
    awarded_by = models.ForeignKey(
        Admin, db_column="awarded_by", null=True, blank=True, on_delete=models.SET_NULL
    )
    updated_by_user = models.ForeignKey(
        User,
        db_column="updated_by_user_id",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="scores_updated_as_user",
    )
    updated_by_admin = models.ForeignKey(
        Admin,
        db_column="updated_by_admin_id",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="scores_updated_as_admin",
    )
    marks = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "scores"
        ordering = ("round_id", "team_id", "criterion_id")


class LeaderboardEntry(models.Model):
    """Read-only projection of ``leaderboard_public`` (rank/team/status only)."""

    team_id = models.UUIDField(primary_key=True)
    event_id = models.UUIDField()
    round_id = models.UUIDField()
    rank_position = models.IntegerField()
    team_name = models.CharField(max_length=150)
    status = models.CharField(max_length=20)

    class Meta:
        managed = False
        db_table = "leaderboard_public"
        ordering = ("event_id", "round_id", "rank_position", "team_name")


class AuthorizedScore(models.Model):
    """Read-only projection of ``authorized_scores``, filtered by the backend."""

    team_id = models.UUIDField(primary_key=True)
    event_id = models.UUIDField()
    round_id = models.UUIDField()
    criterion_id = models.UUIDField()
    team_name = models.CharField(max_length=150)
    criterion_label = models.CharField(max_length=120, null=True, blank=True)
    points = models.DecimalField(max_digits=10, decimal_places=2)
    feedback = models.TextField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)
    updated_by_user_id = models.UUIDField(null=True, blank=True)
    updated_by_admin_id = models.UUIDField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "authorized_scores"
        ordering = ("round_id", "team_id", "criterion_id")

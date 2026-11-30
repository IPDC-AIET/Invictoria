"""Unmanaged mappings for the canonical manual-payment tables."""

import uuid

from django.db import models

from apps.competition.models import Event
from apps.teams.models import Team
from apps.users.admin_models import Admin
from apps.users.models import User


class PaymentConfig(models.Model):
    class PaymentType(models.TextChoices):
        SOLO = "SOLO", "Solo"
        PAIR_TOTAL = "PAIR_TOTAL", "Pair total"
        JOINER = "JOINER", "Joiner"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    event = models.ForeignKey(Event, db_column="event_id", on_delete=models.CASCADE, related_name="payment_configs")
    payment_type = models.CharField(max_length=20, choices=PaymentType.choices)
    amount_paise = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="INR")
    qr_image_path = models.TextField(null=True, blank=True)
    payee_upi_id = models.CharField(max_length=120, null=True, blank=True)
    payee_name = models.CharField(max_length=120, null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "payment_config"
        ordering = ("payment_type",)

    @property
    def amount_display(self):
        return f"{self.currency} {self.amount_paise / 100:.2f}"


class MemberPayment(models.Model):
    class Status(models.TextChoices):
        NOT_SUBMITTED = "NOT_SUBMITTED", "Not submitted"
        SUBMITTED = "SUBMITTED", "Submitted"
        VERIFIED = "VERIFIED", "Verified"
        REJECTED = "REJECTED", "Rejected"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    event = models.ForeignKey(Event, db_column="event_id", on_delete=models.CASCADE)
    team = models.ForeignKey(Team, db_column="team_id", on_delete=models.CASCADE, related_name="payments")
    user = models.ForeignKey(User, db_column="user_id", on_delete=models.RESTRICT, related_name="member_payments")
    amount_paise = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="INR")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.NOT_SUBMITTED)
    payment_type = models.CharField(max_length=20, choices=PaymentConfig.PaymentType.choices)
    proof_path = models.TextField(null=True, blank=True)
    proof_amount_paise = models.PositiveIntegerField()
    proof_owner = models.ForeignKey(
        User,
        db_column="proof_owner_user_id",
        on_delete=models.RESTRICT,
        related_name="owned_payment_proofs",
    )
    payment_reference = models.CharField(max_length=120, null=True, blank=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by_admin = models.ForeignKey(
        Admin,
        db_column="reviewed_by_admin_id",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reviewed_payments",
    )
    rejection_reason = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "member_payments"
        ordering = ("-created_at",)

    @property
    def is_active(self):
        return self.status != self.Status.REJECTED

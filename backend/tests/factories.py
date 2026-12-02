"""Small, explicit factories for canonical backend tests."""

import uuid
from datetime import timedelta

from django.utils import timezone

from apps.common.models import AuditLog
from apps.competition.models import Event, Round, RoundCriteria
from apps.payments.models import MemberPayment, PaymentConfig
from apps.scores.models import AuthorizedScore, LeaderboardEntry
from apps.teams.models import Team
from apps.users.admin_models import Admin
from apps.users.models import User

PASSWORD = "TestPass123!"


def unique_id():
    return uuid.uuid4().hex[:10]


def make_user(role=User.Role.PARTICIPANT, password=PASSWORD, **kwargs):
    suffix = unique_id()
    defaults = {
        "email": f"user-{suffix}@example.com",
        "full_name": f"Participant {suffix}",
        "usn": f"USN-{suffix}".upper()[:20],
        "department": "CSE",
        "contact_number": "9876543210",
        "role": role,
    }
    defaults.update(kwargs)
    return User.objects.create_user(password=password, **defaults)


def make_admin(role=Admin.Role.SUPER_ADMIN, password=PASSWORD, **kwargs):
    suffix = unique_id()
    defaults = {
        "email": f"admin-{suffix}@example.com",
        "full_name": f"Admin {suffix}",
        "role": role,
    }
    defaults.update(kwargs)
    return Admin.objects.create_admin(password=password, **defaults)


def make_event(**kwargs):
    suffix = unique_id()
    now = timezone.now()
    defaults = {
        "title": f"Debate Event {suffix}",
        "description": "Canonical test event",
        "venue": "Main Hall",
        "starts_at": now + timedelta(hours=1),
        "ends_at": now + timedelta(hours=3),
        "registration_closes_at": now + timedelta(days=1),
        "is_completed": False,
        "currency": "INR",
    }
    defaults.update(kwargs)
    return Event.objects.create(**defaults)


def make_payment_configs(event):
    return {
        "SOLO": PaymentConfig.objects.create(
            event=event,
            payment_type=PaymentConfig.PaymentType.SOLO,
            amount_paise=5000,
        ),
        "PAIR_TOTAL": PaymentConfig.objects.create(
            event=event,
            payment_type=PaymentConfig.PaymentType.PAIR_TOTAL,
            amount_paise=10000,
            payee_name="Invictoria",
            payee_upi_id="invictoria@example",
            qr_image_path="payment-qr/qr.png",
        ),
        "JOINER": PaymentConfig.objects.create(
            event=event,
            payment_type=PaymentConfig.PaymentType.JOINER,
            amount_paise=5000,
        ),
    }


def make_round(event, **kwargs):
    suffix = unique_id()
    now = timezone.now()
    defaults = {
        "name": f"Round {suffix}",
        "sequence": 1,
        "description": "Test round",
        "starts_at": now - timedelta(minutes=5),
        "ends_at": now + timedelta(hours=1),
        "status": Round.Status.PUBLISHED,
        "published_at": now,
        "is_scoring_open": True,
    }
    defaults.update(kwargs)
    return Round.objects.create(event=event, **defaults)


def make_criterion(round_obj, **kwargs):
    defaults = {
        "criterion_key": "logic",
        "label": "Logic",
        "max_score": 20,
        "weight": 1,
        "sort_order": 1,
        "is_active": True,
    }
    defaults.update(kwargs)
    return RoundCriteria.objects.create(round=round_obj, **defaults)


def make_team(event, leader=None, member_2=None, **kwargs):
    leader = leader or make_user()
    team_size = 2 if member_2 is not None else kwargs.get("team_size", 1)
    suffix = unique_id()
    defaults = {
        "name": f"Team {suffix}",
        "institution": "Test College",
        "team_size": team_size,
        "approval_status": Team.ApprovalStatus.PENDING,
    }
    defaults.update(kwargs)
    return Team.objects.create(
        event=event, leader=leader, member_2=member_2, **defaults
    )


def make_payment(
    event,
    team,
    user,
    *,
    status=MemberPayment.Status.NOT_SUBMITTED,
    payment_type=PaymentConfig.PaymentType.SOLO,
    amount_paise=5000,
    proof_amount_paise=5000,
    proof_owner=None,
    **kwargs,
):
    defaults = {
        "status": status,
        "payment_type": payment_type,
        "amount_paise": amount_paise,
        "proof_amount_paise": proof_amount_paise,
        "proof_owner": proof_owner or user,
        "proof_path": kwargs.pop("proof_path", None),
        "payment_reference": kwargs.pop("payment_reference", None),
    }
    defaults.update(kwargs)
    return MemberPayment.objects.create(
        event=event, team=team, user=user, **defaults
    )


def make_leaderboard_row(team, round_obj, rank=1):
    return LeaderboardEntry.objects.create(
        team_id=team.pk,
        event_id=team.event_id,
        round_id=round_obj.pk,
        rank_position=rank,
        team_name=team.name,
        status="APPROVED",
    )


def make_exact_score_row(team, round_obj, criterion, points="18.00"):
    return AuthorizedScore.objects.create(
        team_id=team.pk,
        event_id=team.event_id,
        round_id=round_obj.pk,
        criterion_id=criterion.pk,
        team_name=team.name,
        criterion_label=criterion.label,
        points=points,
        feedback="Good argument",
        updated_at=timezone.now(),
    )


def make_audit_log(actor, action="TEST_ACTION", **kwargs):
    defaults = {
        "action": action,
        "changes_json": kwargs.pop("changes_json", {}),
    }
    defaults.update(kwargs)
    if isinstance(actor, Admin):
        defaults["actor_admin"] = actor
    else:
        defaults["actor_user"] = actor
    return AuditLog.objects.create(**defaults)

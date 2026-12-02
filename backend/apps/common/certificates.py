"""Participation-only certificate issuance."""

import secrets

from django.db import transaction

from .models import Certificate
from .services import notify_user, record_audit


@transaction.atomic
def maybe_issue_participation_certificates(team, *, actor=None):
    """Issue one participation certificate per member when they are eligible.

    Eligibility mirrors canonical DB invariants: completed event + APPROVED team
    + verified payment. Certificates are always Participation-only.
    """
    from apps.payments.services import PaymentStateError, get_user_payment_state

    if team.approval_status != "APPROVED":
        return []
    if not team.event.is_completed:
        return []
    try:
        state = get_user_payment_state(team.leader, team=team)
    except PaymentStateError:
        return []
    if not state["payment_verified"]:
        return []

    issued = []
    for member in (team.leader, team.member_2):
        if member is None:
            continue
        certificate, created = Certificate.objects.get_or_create(
            user=member,
            event=team.event,
            defaults={
                "team": team,
                "verification_code": secrets.token_urlsafe(24)[:64],
                "achievement_label": "Participation",
            },
        )
        if created:
            issued.append(certificate)
            notify_user(
                member,
                notification_type="CERTIFICATE",
                title="Participation certificate issued",
                body=f"Your participation certificate for {team.event.title} is ready (code {certificate.verification_code}).",
                event=team.event,
                related_id=certificate.pk,
            )
            if actor is not None:
                record_audit(
                    actor,
                    "CERTIFICATE_ISSUED",
                    target_team=team,
                    target_user=member,
                    changes={
                        "certificate_id": str(certificate.pk),
                        "event_id": str(team.event_id),
                        "verification_code": certificate.verification_code,
                    },
                )
    return issued


def issue_certificates_for_completed_event(event, *, actor=None):
    """Issue missing participation certificates for all eligible teams in a completed event."""
    from apps.teams.models import Team

    if not event.is_completed:
        return []
    teams = Team.objects.filter(
        event=event, approval_status=Team.ApprovalStatus.APPROVED
    ).select_related("event", "leader", "member_2")
    issued = []
    for team in teams:
        issued.extend(maybe_issue_participation_certificates(team, actor=actor))
    return issued

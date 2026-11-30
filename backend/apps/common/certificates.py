"""Participation-only certificate issuance."""

import secrets

from django.db import transaction

from .models import Certificate


@transaction.atomic
def maybe_issue_participation_certificates(team):
    """Issue one participation certificate per member when they are eligible.

    Eligibility is team approval plus verified payment. Certificates are never
    awarded for rank or winnings in this MVP.
    """
    from apps.payments.services import PaymentStateError, get_user_payment_state

    if team.approval_status != "APPROVED":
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
    return issued

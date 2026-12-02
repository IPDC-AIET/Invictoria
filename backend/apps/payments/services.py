"""Manual payment business logic: obligations, proof, admin review, tickets."""

from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from apps.common.exceptions import Conflict
from apps.common.permissions import is_admin
from apps.common.services import notify_team_members, record_audit
from apps.competition.models import Event
from apps.teams.models import Team
from apps.users.models import User

from .models import MemberPayment, PaymentConfig
from .storage import store_proof


class PaymentStateError(Exception):
    """Raised when a canonical payment obligation cannot be resolved."""


def current_event():
    from apps.competition.views import current_event as competition_current_event

    event = competition_current_event()
    if event is None:
        raise NotFound("No current event is configured.")
    return event


def get_payment_config(event, payment_type):
    config = (
        PaymentConfig.objects.filter(
            event=event, payment_type=payment_type, is_active=True
        )
        .order_by("created_at")
        .first()
    )
    if config is None:
        raise PaymentStateError(f"No active {payment_type} payment configuration for this event.")
    return config


def _member_amount(config):
    if config.payment_type == PaymentConfig.PaymentType.PAIR_TOTAL:
        return (config.amount_paise + 1) // 2
    return config.amount_paise


def _build_payment(
    event,
    team,
    member,
    config,
    *,
    payment_type=None,
    proof_amount_paise=None,
):
    resolved_type = payment_type or config.payment_type
    # PostgreSQL trigger invictoria_enforce_payment_invariants requires all
    # PAIR_TOTAL and JOINER rows to have proof_owner_user_id = team.leader_id.
    resolved_proof_owner = (
        team.leader
        if resolved_type
        in {PaymentConfig.PaymentType.PAIR_TOTAL, PaymentConfig.PaymentType.JOINER}
        else member
    )
    return MemberPayment(
        event=event,
        team=team,
        user=member,
        amount_paise=_member_amount(config),
        currency=config.currency,
        payment_type=resolved_type,
        proof_amount_paise=proof_amount_paise or config.amount_paise,
        proof_owner=resolved_proof_owner,
        status=MemberPayment.Status.NOT_SUBMITTED,
    )


def ensure_payment_rows_for_team(team):
    """Create the canonical per-member obligations for a newly registered team.

    A pair has two distinct obligations: the leader's ``PAIR_TOTAL`` row and the
    joiner's ``JOINER`` row. One leader proof covers both, so both rows carry the
    pair total as ``proof_amount_paise`` and point to the leader as proof owner
    once submitted.
    """
    if team.team_size == 1 or team.member_2_id is None:
        config = get_payment_config(team.event, PaymentConfig.PaymentType.SOLO)
        obligations = [(team.leader, config, config.payment_type, config.amount_paise)]
    else:
        pair_config = get_payment_config(team.event, PaymentConfig.PaymentType.PAIR_TOTAL)
        joiner_config = get_payment_config(team.event, PaymentConfig.PaymentType.JOINER)
        obligations = [
            (
                team.leader,
                pair_config,
                PaymentConfig.PaymentType.PAIR_TOTAL,
                pair_config.amount_paise,
            ),
            (
                team.member_2,
                joiner_config,
                PaymentConfig.PaymentType.JOINER,
                pair_config.amount_paise,
            ),
        ]

    created = []
    for member, config, payment_type, proof_amount_paise in obligations:
        if member is None:
            continue
        if (
            MemberPayment.objects.filter(event=team.event, user=member)
            .exclude(status=MemberPayment.Status.REJECTED)
            .exists()
        ):
            continue
        created.append(
            _build_payment(
                team.event,
                team,
                member,
                config,
                payment_type=payment_type,
                proof_amount_paise=proof_amount_paise,
            )
        )
    if created:
        MemberPayment.objects.bulk_create(created)
    return created


def handle_joiner_payment(team, joiner):
    """Create the joiner's obligation when a solo team becomes a pair.

    The leader's existing solo obligation is upgraded to a ``PAIR_TOTAL`` row so
    that one leader proof can cover both canonical member obligations.
    """
    pair_config = get_payment_config(team.event, PaymentConfig.PaymentType.PAIR_TOTAL)
    joiner_config = get_payment_config(team.event, PaymentConfig.PaymentType.JOINER)

    leader_row = active_payment_for(team.leader, team)
    # Only upgrade an unpaid solo obligation to PAIR_TOTAL; if the leader already
    # submitted/verified solo payment, keep their row intact and bill the joiner alone.
    leader_unpaid = (
        leader_row is not None
        and leader_row.payment_type == PaymentConfig.PaymentType.SOLO
        and leader_row.status == MemberPayment.Status.NOT_SUBMITTED
    )
    if leader_unpaid:
        leader_row.payment_type = PaymentConfig.PaymentType.PAIR_TOTAL
        leader_row.amount_paise = _member_amount(pair_config)
        leader_row.proof_amount_paise = pair_config.amount_paise
        leader_row.save(
            update_fields=["payment_type", "amount_paise", "proof_amount_paise", "updated_at"]
        )

    if (
        MemberPayment.objects.filter(event=team.event, user=joiner)
        .exclude(status=MemberPayment.Status.REJECTED)
        .exists()
    ):
        return None
    payment = _build_payment(
        team.event,
        team,
        joiner,
        joiner_config,
        payment_type=PaymentConfig.PaymentType.JOINER,
        proof_amount_paise=pair_config.amount_paise,
    )
    payment.save()
    return payment


def team_for_user(user, event=None, team=None):
    if team is not None:
        return team
    from apps.teams.services import get_team_for_user

    event_id = getattr(event, "pk", event)
    return get_team_for_user(user, event_id)


def active_payment_for(user, team, event=None):
    event_id = getattr(event, "pk", event) if event is not None else team.event_id
    return (
        MemberPayment.objects.filter(event_id=event_id, user=user, team=team)
        .exclude(status=MemberPayment.Status.REJECTED)
        .order_by("-created_at")
        .first()
    )


def get_user_payment_state(user, event=None, team=None):
    """Return a single authoritative snapshot of team approval + payment state."""
    team = team_for_user(user, event=event, team=team)
    if team is None:
        return {
            "team": None,
            "event": event,
            "rows": [],
            "active_row": None,
            "team_approved": False,
            "payment_verified": False,
        }

    event_id = getattr(event, "pk", event) if event is not None else team.event_id
    rows = list(
        MemberPayment.objects.filter(team=team, event_id=event_id)
        .select_related("user", "reviewed_by_admin")
        .order_by("user_id", "-created_at")
    )
    active_by_user = {}
    for row in rows:
        if row.status != MemberPayment.Status.REJECTED and row.user_id not in active_by_user:
            active_by_user[row.user_id] = row
    active_row = active_by_user.get(user.pk)
    expected_members = {team.leader_id} | ({team.member_2_id} if team.member_2_id else set())
    verified = all(
        row.status == MemberPayment.Status.VERIFIED
        for uid, row in active_by_user.items()
        if uid in expected_members
    ) and set(active_by_user) >= expected_members

    return {
        "team": team,
        "event": team.event,
        "rows": rows,
        "active_by_user": active_by_user,
        "active_row": active_row,
        "team_approved": team.approval_status == Team.ApprovalStatus.APPROVED,
        "payment_verified": verified,
    }


def _copy_pair_proof_to_members(row, config):
    """Copy one leader pair proof to the other member's active obligation."""
    if row.team is None or row.team.member_2_id is None:
        return
    siblings = (
        MemberPayment.objects.filter(
            event=row.event,
            team=row.team,
            user_id__in={row.team.leader_id, row.team.member_2_id},
        )
        .exclude(status=MemberPayment.Status.REJECTED)
        .exclude(pk=row.pk)
    )
    for sibling in siblings:
        # Do not overwrite a member's own already-submitted or verified proof.
        if sibling.proof_owner_id == sibling.user_id and sibling.status in {
            MemberPayment.Status.SUBMITTED,
            MemberPayment.Status.VERIFIED,
        }:
            continue
        sibling.status = MemberPayment.Status.SUBMITTED
        sibling.proof_path = row.proof_path
        sibling.proof_amount_paise = config.amount_paise
        sibling.proof_owner = row.proof_owner
        sibling.payment_reference = row.payment_reference
        sibling.submitted_at = row.submitted_at
        sibling.rejection_reason = None
        sibling.reviewed_at = None
        sibling.reviewed_by_admin = None
        sibling.save(
            update_fields=[
                "status",
                "proof_path",
                "proof_amount_paise",
                "proof_owner",
                "payment_reference",
                "submitted_at",
                "rejection_reason",
                "reviewed_at",
                "reviewed_by_admin",
                "updated_at",
            ]
        )


UTR_ONLY_PROOF_PATH = "utr-only"


@transaction.atomic
def submit_proof(user, uploaded_file=None, payment_reference=None):
    state = get_user_payment_state(user)
    team = state["team"]
    if team is None:
        raise PaymentStateError("Register a team before submitting payment proof.")

    row = state["active_row"]
    if row is None:
        row = _fresh_replacement_row(state["rows"], user)

    if row.status == MemberPayment.Status.VERIFIED:
        raise Conflict("This payment is already verified.")
    if row.status == MemberPayment.Status.SUBMITTED:
        raise Conflict("A payment proof is already awaiting review.")

    is_pair_team = team.member_2_id is not None
    if (
        is_pair_team
        and row.payment_type == PaymentConfig.PaymentType.PAIR_TOTAL
        and team.leader_id != user.pk
    ):
        raise PermissionDenied("The team leader must upload the pair payment proof.")

    cleaned_reference = (payment_reference or "").strip() or None
    if uploaded_file is None and not cleaned_reference:
        raise ValidationError(
            {"payment_reference": "Enter a UPI / transaction reference (UTR)."}
        )
    if (
        cleaned_reference
        and row.payment_type != PaymentConfig.PaymentType.JOINER
        and MemberPayment.objects.filter(payment_reference__iexact=cleaned_reference)
        .exclude(payment_type=PaymentConfig.PaymentType.JOINER)
        .exclude(pk=row.pk)
        .exists()
    ):
        raise Conflict("This UPI / transaction reference (UTR) has already been submitted.")

    config = get_payment_config(team.event, row.payment_type)
    expected_proof_amount = (
        get_payment_config(team.event, PaymentConfig.PaymentType.PAIR_TOTAL).amount_paise
        if row.payment_type == PaymentConfig.PaymentType.JOINER
        else config.amount_paise
    )
    resolved_proof_owner = (
        team.leader
        if row.payment_type
        in {PaymentConfig.PaymentType.PAIR_TOTAL, PaymentConfig.PaymentType.JOINER}
        else user
    )
    # Persist a non-empty sentinel when participants submit UTR-only without an
    # image so DB payment invariants remain satisfied without changing schema.
    proof_path = (
        store_proof(uploaded_file, user.pk)
        if uploaded_file is not None
        else UTR_ONLY_PROOF_PATH
    )
    # PostgreSQL trigger invictoria_enforce_payment_invariants requires both
    # proof_path and payment_reference on SUBMITTED rows; keep image-only API
    # uploads valid on Postgres with a deterministic per-payment reference.
    effective_reference = cleaned_reference or f"PROOF-{row.pk.hex[:12].upper()}"

    row.status = MemberPayment.Status.SUBMITTED
    row.proof_path = proof_path
    row.proof_amount_paise = expected_proof_amount
    row.proof_owner = resolved_proof_owner
    row.payment_reference = effective_reference
    row.submitted_at = timezone.now()
    row.reviewed_at = None
    row.reviewed_by_admin = None
    row.rejection_reason = None
    try:
        row.save(
            update_fields=[
                "status",
                "proof_path",
                "proof_amount_paise",
                "proof_owner",
                "payment_reference",
                "submitted_at",
                "reviewed_at",
                "reviewed_by_admin",
                "rejection_reason",
                "updated_at",
            ]
        )
    except IntegrityError as exc:
        raise Conflict(
            "This UPI / transaction reference (UTR) or active payment has already been submitted."
        ) from exc

    if row.payment_type == PaymentConfig.PaymentType.PAIR_TOTAL:
        # After a rejected pair proof both member rows are retained as REJECTED.
        # The leader's new row is created above; give the second member a fresh
        # active row too so one proof can cover both canonical obligations.
        rows = list(state["rows"]) + [row]
        for member in (team.leader, team.member_2):
            if member is None:
                continue
            if any(
                candidate.user_id == member.pk
                and candidate.status != MemberPayment.Status.REJECTED
                for candidate in rows
            ):
                continue
            rows.append(_fresh_replacement_row(rows, member))
        _copy_pair_proof_to_members(row, config)

    record_audit(
        user,
        "PAYMENT_PROOF_SUBMITTED",
        target_team=team,
        target_user=user,
        changes={"payment_id": str(row.pk), "status": row.status},
    )
    notify_team_members(
        team,
        notification_type="PAYMENT",
        title="Payment proof submitted",
        body="Your payment proof was submitted for admin verification.",
        event=team.event,
        related_id=row.pk,
    )
    return row


def _fresh_replacement_row(rows, user):
    """Create a new active row after a rejection; rejected proofs are retained."""
    previous = next((row for row in rows if row.user_id == user.pk), None)
    if previous is None or previous.status != MemberPayment.Status.REJECTED:
        raise PaymentStateError("No active payment obligation is available for resubmission.")
    resolved_owner = (
        previous.team.leader
        if previous.payment_type
        in {PaymentConfig.PaymentType.PAIR_TOTAL, PaymentConfig.PaymentType.JOINER}
        else previous.user
    )
    return MemberPayment.objects.create(
        event=previous.event,
        team=previous.team,
        user=previous.user,
        amount_paise=previous.amount_paise,
        currency=previous.currency,
        payment_type=previous.payment_type,
        proof_amount_paise=previous.proof_amount_paise,
        proof_owner=resolved_owner,
        status=MemberPayment.Status.NOT_SUBMITTED,
    )


def _pair_proof_rows(payment):
    """Return all obligations covered by one leader-uploaded pair proof."""
    if (
        not payment.proof_path
        or payment.team is None
        or payment.team.member_2_id is None
        or payment.payment_type
        not in {PaymentConfig.PaymentType.PAIR_TOTAL, PaymentConfig.PaymentType.JOINER}
        or payment.proof_owner_id != payment.team.leader_id
    ):
        return [payment]
    qs = MemberPayment.objects.filter(
        event=payment.event,
        team=payment.team,
        payment_type__in={
            PaymentConfig.PaymentType.PAIR_TOTAL,
            PaymentConfig.PaymentType.JOINER,
        },
        proof_path=payment.proof_path,
        status=MemberPayment.Status.SUBMITTED,
    )
    if payment.payment_reference is not None:
        qs = qs.filter(payment_reference=payment.payment_reference)
    return list(qs.order_by("user_id", "-created_at"))


@transaction.atomic
def approve_payment(payment, actor):
    if payment.status == MemberPayment.Status.VERIFIED:
        return payment, False
    if payment.status != MemberPayment.Status.SUBMITTED:
        raise Conflict("Only a submitted payment proof can be approved.")

    reviewed_at = timezone.now()
    rows = _pair_proof_rows(payment)
    for row in rows:
        row.status = MemberPayment.Status.VERIFIED
        row.reviewed_at = reviewed_at
        row.reviewed_by_admin_id = actor.pk if is_admin(actor) else None
        row.rejection_reason = None
        row.save(
            update_fields=["status", "reviewed_at", "reviewed_by_admin", "rejection_reason", "updated_at"]
        )
        record_audit(
            actor,
            "PAYMENT_VERIFIED",
            target_team=row.team,
            target_user=row.user,
            changes={"payment_id": str(row.pk)},
        )

    team = payment.team
    notify_team_members(
        team,
        notification_type="PAYMENT",
        title="Payment verified",
        body="Your payment was verified. Your confirmed ticket is available.",
        event=team.event,
        related_id=payment.pk,
    )
    from apps.common.certificates import maybe_issue_participation_certificates

    maybe_issue_participation_certificates(team)
    return payment, True


@transaction.atomic
def reject_payment(payment, actor, reason):
    if not str(reason).strip():
        raise ValidationError({"reason": "A rejection reason is required."})
    if payment.status == MemberPayment.Status.REJECTED:
        return payment
    if payment.status != MemberPayment.Status.SUBMITTED:
        raise Conflict("Only a submitted payment proof can be rejected.")

    reviewed_at = timezone.now()
    rows = _pair_proof_rows(payment)
    for row in rows:
        row.status = MemberPayment.Status.REJECTED
        row.reviewed_at = reviewed_at
        row.reviewed_by_admin_id = actor.pk if is_admin(actor) else None
        row.rejection_reason = str(reason).strip()
        row.save(
            update_fields=["status", "reviewed_at", "reviewed_by_admin", "rejection_reason", "updated_at"]
        )
        record_audit(
            actor,
            "PAYMENT_REJECTED",
            target_team=row.team,
            target_user=row.user,
            changes={"payment_id": str(row.pk), "reason": row.rejection_reason},
        )

    notify_team_members(
        payment.team,
        notification_type="PAYMENT",
        title="Payment proof rejected",
        body=f"Your payment proof was rejected. You may submit a new proof. Reason: {reason}",
        event=payment.team.event,
        related_id=payment.pk,
    )
    return payment


def ticket_for_user(user):
    state = get_user_payment_state(user)
    team = state["team"]
    if team is None:
        raise PaymentStateError("Register a team before requesting a ticket.")
    if not state["payment_verified"]:
        raise Conflict("Payment is not verified yet.")
    return {
        "ticket_id": f"INV-{team.event_id}-{team.pk}".upper(),
        "status": "VERIFIED",
        "event": team.event.title,
        "event_id": str(team.event_id),
        "team": team.name,
        "team_id": str(team.pk),
        "members": [
            member.full_name
            for member in (team.leader, team.member_2)
            if member is not None
        ],
        "team_approval_status": team.approval_status,
        "issued_at": timezone.now().isoformat(),
    }

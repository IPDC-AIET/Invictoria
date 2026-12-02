"""Tests for SUPER_ADMIN force-delete of users and teams with linked records."""

import pytest
from rest_framework.test import APIClient

from apps.common.models import AuditLog, Certificate
from apps.payments.models import MemberPayment, PaymentConfig
from apps.teams.models import Team
from apps.users.models import User
from tests.factories import (
    make_admin,
    make_event,
    make_team,
    make_user,
)


def _client_for(actor):
    client = APIClient()
    client.force_authenticate(user=actor)
    return client


@pytest.mark.django_db
def test_super_admin_can_force_delete_user_with_team_and_payment():
    super_admin = make_admin(email="superdel@invictoria.test", role="SUPER_ADMIN")
    regular_admin = make_admin(email="admindel@invictoria.test", role="ADMIN")
    event = make_event()

    leader = make_user(email="leaderdel@invictoria.test", usn="4AL22CS801")
    team = make_team(event=event, leader=leader, name="ForceDeleteTeam", team_size=1)
    MemberPayment.objects.create(
        event=event,
        team=team,
        user=leader,
        amount_paise=5000,
        payment_type=PaymentConfig.PaymentType.SOLO,
        proof_amount_paise=5000,
        proof_owner=leader,
        status=MemberPayment.Status.VERIFIED,
    )
    Certificate.objects.create(
        event=event,
        team=team,
        user=leader,
        verification_code="CERT-FD-001",
        achievement_label="Participation",
    )

    admin_client = _client_for(regular_admin)
    assert admin_client.delete(f"/api/v1/admin/users/{leader.pk}?force=true").status_code == 403

    super_client = _client_for(super_admin)
    response = super_client.delete(f"/api/v1/admin/users/{leader.pk}?force=true")
    assert response.status_code == 204

    assert not User.objects.filter(pk=leader.pk).exists()
    assert not Team.objects.filter(pk=team.pk).exists()
    assert not MemberPayment.objects.filter(team_id=team.pk).exists()
    assert not Certificate.objects.filter(user_id=leader.pk).exists()
    assert AuditLog.objects.filter(action="USER_FORCE_DELETED").exists()


@pytest.mark.django_db
def test_super_admin_can_force_delete_team_with_verified_payment():
    super_admin = make_admin(email="superteamdel@invictoria.test", role="SUPER_ADMIN")
    regular_admin = make_admin(email="adminteamdel@invictoria.test", role="ADMIN")
    event = make_event()
    leader = make_user(email="teamdel_leader@invictoria.test", usn="4AL22CS802")
    team = make_team(event=event, leader=leader, name="ForceDeleteTeam2", team_size=1)
    MemberPayment.objects.create(
        event=event,
        team=team,
        user=leader,
        amount_paise=5000,
        payment_type=PaymentConfig.PaymentType.SOLO,
        proof_amount_paise=5000,
        proof_owner=leader,
        status=MemberPayment.Status.VERIFIED,
    )

    admin_client = _client_for(regular_admin)
    assert admin_client.delete(f"/api/v1/admin/teams/{team.pk}?force=true").status_code == 403

    super_client = _client_for(super_admin)
    response = super_client.delete(f"/api/v1/admin/teams/{team.pk}?force=true")
    assert response.status_code == 204
    assert not Team.objects.filter(pk=team.pk).exists()
    assert AuditLog.objects.filter(action="TEAM_FORCE_DELETED").exists()

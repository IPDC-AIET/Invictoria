"""Serializer tests for the canonical team registration contract."""

from django.test import SimpleTestCase

from apps.teams.models import Team, TeamJoinRequest
from apps.teams.serializers import (
    JoinRequestReviewSerializer,
    TeamRegistrationSerializer,
)


class TeamModelMappingTests(SimpleTestCase):
    def test_models_are_unmanaged_and_use_canonical_tables(self):
        self.assertFalse(Team._meta.managed)
        self.assertEqual(Team._meta.db_table, "teams")
        self.assertFalse(TeamJoinRequest._meta.managed)
        self.assertEqual(TeamJoinRequest._meta.db_table, "team_join_requests")
        self.assertEqual(Team._meta.get_field("leader").column, "leader_id")
        self.assertEqual(Team._meta.get_field("member_2").column, "member_2_id")


class TeamRegistrationSerializerTests(SimpleTestCase):
    def payload(self, **overrides):
        data = {
            "event_id": "0b1e2f3a-4c5d-4e6f-8a9b-0c1d2e3f4a5b",
            "name": "  Logic   Warriors  ",
            "institution": "AIET",
            "team_size": 1,
        }
        data.update(overrides)
        return data

    def test_valid_solo_registration(self):
        serializer = TeamRegistrationSerializer(data=self.payload())
        assert serializer.is_valid(), serializer.errors
        assert serializer.validated_data["name"] == "Logic Warriors"

    def test_event_id_is_optional_so_server_can_resolve_active_event(self):
        data = self.payload()
        data.pop("event_id")
        serializer = TeamRegistrationSerializer(data=data)
        assert serializer.is_valid(), serializer.errors
        assert "event_id" not in serializer.validated_data

    def test_pair_registration_requires_member_email(self):
        serializer = TeamRegistrationSerializer(data=self.payload(team_size=2))
        assert not serializer.is_valid()
        assert "member_email" in serializer.errors

    def test_solo_registration_rejects_member_email(self):
        serializer = TeamRegistrationSerializer(
            data=self.payload(member_email="member@example.com")
        )
        assert not serializer.is_valid()
        assert "member_email" in serializer.errors

    def test_rejects_non_string_name_and_string_team_size(self):
        serializer = TeamRegistrationSerializer(data=self.payload(name=123))
        assert not serializer.is_valid()
        assert "name" in serializer.errors

        serializer = TeamRegistrationSerializer(data=self.payload(team_size="2"))
        assert not serializer.is_valid()
        assert "team_size" in serializer.errors

    def test_rejects_unknown_fields(self):
        serializer = TeamRegistrationSerializer(data=self.payload(role="SUPER_ADMIN"))
        assert not serializer.is_valid()
        assert "non_field_errors" in serializer.errors


class JoinRequestReviewSerializerTests(SimpleTestCase):
    def test_rejection_requires_reason(self):
        serializer = JoinRequestReviewSerializer(data={"status": "REJECTED"})
        assert not serializer.is_valid()
        assert "rejection_reason" in serializer.errors

    def test_acceptance_does_not_require_reason(self):
        serializer = JoinRequestReviewSerializer(data={"status": "ACCEPTED"})
        assert serializer.is_valid(), serializer.errors

from datetime import datetime, timezone
from uuid import UUID

from django.test import SimpleTestCase

from apps.teams.models import Team, TeamMember
from apps.teams.serializers import (
    TeamDetailSerializer,
    TeamMemberInputSerializer,
    TeamMemberReadSerializer,
    TeamRegistrationSerializer,
)


class TeamModelMappingTests(SimpleTestCase):
    def test_database_owned_models_use_confirmed_tables_and_uuid_keys(self):
        self.assertFalse(Team._meta.managed)
        self.assertEqual(Team._meta.db_table, "teams")
        self.assertEqual(Team._meta.pk.get_internal_type(), "UUIDField")
        self.assertFalse(TeamMember._meta.managed)
        self.assertEqual(TeamMember._meta.db_table, "team_members")
        self.assertEqual(TeamMember._meta.pk.get_internal_type(), "UUIDField")


class TeamRegistrationSerializerTests(SimpleTestCase):
    def setUp(self):
        self.payload = {
            "name": "Logic Warriors",
            "institution": "AIET",
            "team_size": 2,
            "members": [
                {
                    "name": "Leader",
                    "email": "LEADER@example.com",
                    "phone": "9876543210",
                    "is_leader": True,
                },
                {
                    "name": "Member",
                    "email": "member@example.com",
                    "phone": None,
                    "is_leader": False,
                },
            ],
        }

    def test_accepts_contract_fields_and_normalizes_member_emails(self):
        serializer = TeamRegistrationSerializer(data=self.payload)

        self.assertTrue(serializer.is_valid(), serializer.errors)
        self.assertEqual(
            serializer.validated_data["members"][0]["email"],
            "leader@example.com",
        )

    def test_rejects_separate_team_password_and_local_only_fields(self):
        for field in ("password", "team_name", "topic_id", "stance", "email"):
            with self.subTest(field=field):
                payload = dict(self.payload, **{field: "not-supported"})
                serializer = TeamRegistrationSerializer(data=payload)
                self.assertFalse(serializer.is_valid())
                self.assertIn("non_field_errors", serializer.errors)

    def test_team_size_uses_schema_range_and_strict_json_integer(self):
        for value in (0, 5, "2", 2.0, True):
            with self.subTest(value=value):
                payload = dict(self.payload, team_size=value)
                serializer = TeamRegistrationSerializer(data=payload)
                self.assertFalse(serializer.is_valid())
                self.assertIn("team_size", serializer.errors)

    def test_member_fields_follow_documented_schema_and_reject_unknown_fields(self):
        member = {
            "name": "Leader",
            "email": "leader@example.com",
            "phone": "1234567890",
            "is_leader": True,
        }
        serializer = TeamMemberInputSerializer(data=member)
        self.assertTrue(serializer.is_valid(), serializer.errors)

        member["usn"] = "4AI24CS001"
        serializer = TeamMemberInputSerializer(data=member)
        self.assertFalse(serializer.is_valid())
        self.assertIn("non_field_errors", serializer.errors)

    def test_duplicate_member_emails_are_rejected_case_insensitively(self):
        payload = dict(self.payload)
        payload["members"] = [
            self.payload["members"][0],
            {
                "name": "Second",
                "email": "leader@EXAMPLE.com",
                "is_leader": False,
            },
        ]
        serializer = TeamRegistrationSerializer(data=payload)

        self.assertFalse(serializer.is_valid())
        self.assertIn("members", serializer.errors)


class TeamResponseSerializerTests(SimpleTestCase):
    def test_team_response_uses_uuid_and_safe_schema_fields(self):
        now = datetime(2026, 1, 1, tzinfo=timezone.utc)
        team = Team(
            id=UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
            name="Logic Warriors",
            institution="AIET",
            team_size=2,
            approval_status=Team.ApprovalStatus.PENDING,
            reviewed_by=UUID("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"),
            created_at=now,
            updated_at=now,
        )

        data = TeamDetailSerializer(team).data

        self.assertEqual(data["id"], "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")
        self.assertEqual(data["approval_status"], "PENDING")
        self.assertNotIn("reviewed_by", data)
        self.assertNotIn("password", data)
        self.assertNotIn("password_hash", data)

    def test_member_response_excludes_fields_absent_from_shared_schema(self):
        member = TeamMember(
            id=UUID("cccccccc-cccc-cccc-cccc-cccccccccccc"),
            name="Asha",
            email="asha@example.com",
            phone=None,
            is_leader=True,
        )

        data = TeamMemberReadSerializer(member).data

        self.assertEqual(data["id"], "cccccccc-cccc-cccc-cccc-cccccccccccc")
        self.assertNotIn("attended", data)
        self.assertNotIn("usn", data)

"""Team API serializers based on the proposed v1 contract and current DDL."""

from collections.abc import Mapping

from rest_framework import serializers

from .models import Team, TeamMember


class StrictStringField(serializers.CharField):
    """Reject non-string JSON values instead of coercing them."""

    def to_internal_value(self, data):
        if not isinstance(data, str):
            self.fail("invalid")
        return super().to_internal_value(data)


class StrictEmailField(serializers.EmailField):
    """Validate email strings without coercing other JSON value types."""

    def to_internal_value(self, data):
        if not isinstance(data, str):
            self.fail("invalid")
        return super().to_internal_value(data)


class StrictIntegerField(serializers.IntegerField):
    """Accept JSON integers, but not strings, floats, or booleans."""

    def to_internal_value(self, data):
        if type(data) is not int:
            self.fail("invalid")
        return super().to_internal_value(data)


class StrictBooleanField(serializers.BooleanField):
    """Accept JSON booleans without DRF's string/number coercions."""

    def to_internal_value(self, data):
        if type(data) is not bool:
            self.fail("invalid")
        return super().to_internal_value(data)


class RejectUnknownFieldsMixin:
    """Reject fields absent from the approved request contract."""

    def to_internal_value(self, data):
        if isinstance(data, Mapping) and set(data) - set(self.fields):
            raise serializers.ValidationError(
                {"non_field_errors": ["Unknown or unsupported fields are not allowed."]}
            )
        return super().to_internal_value(data)


class TeamMemberInputSerializer(
    RejectUnknownFieldsMixin,
    serializers.Serializer,
):
    name = StrictStringField(max_length=120, trim_whitespace=True)
    email = StrictEmailField(max_length=255, trim_whitespace=True)
    phone = StrictStringField(
        max_length=20,
        trim_whitespace=True,
        required=False,
        allow_blank=True,
        allow_null=True,
    )
    is_leader = StrictBooleanField(required=False, default=False)

    def validate_email(self, value):
        return value.lower()


class TeamRegistrationSerializer(
    RejectUnknownFieldsMixin,
    serializers.Serializer,
):
    """Validate the proposed POST /api/v1/teams payload.

    The schema constrains the team_size column to 1–4. The permitted roster
    cardinality and the relationship between team_size and members are
    unresolved, so this serializer does not enforce either policy.
    """

    name = StrictStringField(max_length=150, trim_whitespace=True)
    institution = StrictStringField(max_length=200, trim_whitespace=True)
    team_size = StrictIntegerField(min_value=1, max_value=4)
    members = TeamMemberInputSerializer(many=True)

    def validate_members(self, members):
        emails = [member["email"] for member in members]
        if len(emails) != len(set(emails)):
            raise serializers.ValidationError(
                "Member email addresses must be unique within the team."
            )
        return members


class TeamDetailSerializer(serializers.ModelSerializer):
    """Read-only team fields that do not expose reviewer identifiers."""

    class Meta:
        model = Team
        fields = (
            "id",
            "name",
            "institution",
            "team_size",
            "approval_status",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class TeamMemberReadSerializer(serializers.ModelSerializer):
    """Safe member fields; the shared schema has no attendance controls."""

    class Meta:
        model = TeamMember
        fields = ("id", "name", "email", "phone", "is_leader")
        read_only_fields = fields

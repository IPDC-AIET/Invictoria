"""Team serializers for the canonical leader/member_2 model."""

from rest_framework import serializers

from apps.common.validators import (
    normalize_email,
    normalize_team_name,
    normalize_usn,
    require_non_empty,
    validate_contact_number,
)
from apps.users.models import User

from .models import Team, TeamJoinRequest


class StrictStringField(serializers.CharField):
    def to_internal_value(self, data):
        if not isinstance(data, str):
            self.fail("invalid")
        return super().to_internal_value(data)


class StrictIntegerField(serializers.IntegerField):
    def to_internal_value(self, data):
        if type(data) is not int:
            self.fail("invalid")
        return super().to_internal_value(data)


class RejectUnknownFieldsMixin:
    def to_internal_value(self, data):
        if hasattr(data, "keys"):
            unknown = set(data) - set(self.fields)
            if unknown:
                raise serializers.ValidationError(
                    {"non_field_errors": [f"Unsupported field(s): {', '.join(sorted(unknown))}."]}
                )
        return super().to_internal_value(data)


class MemberSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "email", "full_name", "usn", "department")
        read_only_fields = fields


class TeamRegistrationSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    # Optional so a participant whose client could not fetch the event catalog
    # (for example during a Render cold start) can still submit; the service
    # resolves the single active event on the server.
    event_id = serializers.UUIDField(required=False)
    name = StrictStringField(max_length=150, trim_whitespace=True)
    institution = StrictStringField(max_length=200, trim_whitespace=True)
    team_size = StrictIntegerField(min_value=1, max_value=2)
    member_email = serializers.EmailField(required=False, allow_blank=False)
    member_name = StrictStringField(
        max_length=120, required=False, allow_blank=True, trim_whitespace=True
    )
    member_usn = StrictStringField(
        max_length=20, required=False, allow_blank=True, trim_whitespace=True
    )

    def validate_name(self, value):
        return normalize_team_name(value)

    def validate_member_email(self, value):
        return normalize_email(value)

    def validate_member_usn(self, value):
        cleaned = normalize_usn(value)
        return cleaned or ""

    def validate(self, attrs):
        if attrs["team_size"] == 2 and not attrs.get("member_email"):
            raise serializers.ValidationError(
                {"member_email": "A second member email is required for a two-member team."}
            )
        if attrs["team_size"] == 1 and (
            attrs.get("member_email") or attrs.get("member_name") or attrs.get("member_usn")
        ):
            raise serializers.ValidationError(
                {"member_email": "A solo team cannot include a second member."}
            )
        return attrs


class TeamDetailSerializer(serializers.ModelSerializer):
    event_id = serializers.UUIDField(read_only=True)
    event_title = serializers.CharField(source="event.title", read_only=True)
    leader = MemberSummarySerializer(read_only=True)
    member_2 = MemberSummarySerializer(read_only=True)
    assigned_volunteer = MemberSummarySerializer(read_only=True)

    class Meta:
        model = Team
        fields = (
            "id",
            "event_id",
            "event_title",
            "name",
            "institution",
            "team_size",
            "leader",
            "member_2",
            "assigned_volunteer",
            "approval_status",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class TeamProfileUpdateSerializer(RejectUnknownFieldsMixin, serializers.ModelSerializer):
    class Meta:
        model = Team
        fields = ("name", "institution")

    def validate_name(self, value):
        return normalize_team_name(value)


class AdminTeamStatusSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    status = serializers.ChoiceField(choices=Team.ApprovalStatus.choices)


class AdminTeamAssignmentSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    volunteer_id = serializers.UUIDField(allow_null=True)


class AdminVolunteerBulkAssignSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    assign_team_ids = serializers.ListField(
        child=serializers.UUIDField(), required=False, default=list
    )
    unassign_team_ids = serializers.ListField(
        child=serializers.UUIDField(), required=False, default=list
    )


class VolunteerParticipantCreateSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    full_name = StrictStringField(max_length=120)
    email = serializers.EmailField()
    usn = StrictStringField(max_length=20)
    department = StrictStringField(max_length=80)
    contact_number = StrictStringField(max_length=15)

    def validate_full_name(self, value):
        return require_non_empty(value, "Full name")

    def validate_email(self, value):
        return normalize_email(value)

    def validate_usn(self, value):
        cleaned = normalize_usn(value)
        if not cleaned:
            raise serializers.ValidationError("USN is required.")
        return cleaned

    def validate_department(self, value):
        return require_non_empty(value, "Department")

    def validate_contact_number(self, value):
        return validate_contact_number(value)


class VolunteerParticipantUpdateSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    team_id = serializers.UUIDField(required=False)
    full_name = StrictStringField(max_length=120, required=False)
    email = serializers.EmailField(required=False)
    usn = StrictStringField(max_length=20, required=False)
    department = StrictStringField(max_length=80, required=False)
    contact_number = StrictStringField(max_length=15, required=False)

    def validate_full_name(self, value):
        return require_non_empty(value, "Full name")

    def validate_email(self, value):
        return normalize_email(value)

    def validate_usn(self, value):
        cleaned = normalize_usn(value)
        if not cleaned:
            raise serializers.ValidationError("USN cannot be blank.")
        return cleaned

    def validate_department(self, value):
        return require_non_empty(value, "Department")

    def validate_contact_number(self, value):
        return validate_contact_number(value)

    def validate(self, attrs):
        editable = {"full_name", "email", "usn", "department", "contact_number"}
        if not any(field in attrs for field in editable):
            raise serializers.ValidationError(
                {"non_field_errors": ["Provide at least one participant field to update."]}
            )
        return attrs


class VolunteerTeamUpdateSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    name = StrictStringField(max_length=150, required=False)
    institution = StrictStringField(max_length=200, required=False)

    def validate_name(self, value):
        cleaned = normalize_team_name(value)
        if not cleaned:
            raise serializers.ValidationError("Team name cannot be blank.")
        return cleaned

    def validate_institution(self, value):
        return require_non_empty(value, "Institution")

    def validate(self, attrs):
        if not attrs:
            raise serializers.ValidationError(
                {"non_field_errors": ["Provide at least one team field to update."]}
            )
        return attrs


class JoinRequestCreateSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    team_id = serializers.UUIDField()


class JoinRequestByNameSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    team_name = StrictStringField(max_length=150, trim_whitespace=True)
    event_id = serializers.UUIDField(required=False)

    def validate_team_name(self, value):
        return normalize_team_name(value)


class JoinRequestReviewSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    status = serializers.ChoiceField(
        choices=[TeamJoinRequest.Status.ACCEPTED, TeamJoinRequest.Status.REJECTED]
    )
    rejection_reason = serializers.CharField(required=False, allow_blank=True, default="")

    def validate(self, attrs):
        if attrs["status"] == TeamJoinRequest.Status.REJECTED and not attrs.get("rejection_reason"):
            raise serializers.ValidationError(
                {"rejection_reason": "A reason is required when rejecting a request."}
            )
        return attrs


class JoinRequestSerializer(serializers.ModelSerializer):
    team_id = serializers.UUIDField(read_only=True)
    event_id = serializers.UUIDField(read_only=True)
    team_name = serializers.CharField(source="team.name", read_only=True)
    team_institution = serializers.CharField(source="team.institution", read_only=True)
    leader_name = serializers.CharField(source="team.leader.full_name", read_only=True)
    requester = MemberSummarySerializer(read_only=True)

    class Meta:
        model = TeamJoinRequest
        fields = (
            "id",
            "team_id",
            "event_id",
            "team_name",
            "team_institution",
            "leader_name",
            "requester",
            "status",
            "reviewed_at",
            "accepted_at",
            "rejection_reason",
            "created_at",
        )
        read_only_fields = fields


class AdminJoinRequestSerializer(JoinRequestSerializer):
    event_title = serializers.SerializerMethodField()
    team_size = serializers.IntegerField(source="team.team_size", read_only=True)
    team_approval_status = serializers.CharField(source="team.approval_status", read_only=True)
    leader_email = serializers.CharField(source="team.leader.email", read_only=True)
    reviewed_by_name = serializers.SerializerMethodField()

    class Meta(JoinRequestSerializer.Meta):
        fields = JoinRequestSerializer.Meta.fields + (
            "event_title",
            "team_size",
            "team_approval_status",
            "leader_email",
            "reviewed_by_name",
            "updated_at",
        )
        read_only_fields = fields

    def get_event_title(self, obj):
        if obj.event_id and obj.event:
            return obj.event.title
        return obj.team.event.title if obj.team_id and obj.team and obj.team.event else None

    def get_reviewed_by_name(self, obj):
        if obj.reviewed_by_user_id and obj.reviewed_by_user:
            return obj.reviewed_by_user.full_name
        return None


class AdminTeamCreateSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    event_id = serializers.UUIDField()
    name = StrictStringField(max_length=150, trim_whitespace=True)
    institution = StrictStringField(max_length=200, trim_whitespace=True)
    leader_id = serializers.UUIDField(required=False, allow_null=True)
    leader_email = serializers.EmailField(required=False, allow_blank=False)
    member_2_id = serializers.UUIDField(required=False, allow_null=True)
    member_email = serializers.EmailField(required=False, allow_blank=False)
    assigned_volunteer_id = serializers.UUIDField(required=False, allow_null=True)
    approval_status = serializers.ChoiceField(
        choices=Team.ApprovalStatus.choices,
        required=False,
        default=Team.ApprovalStatus.PENDING,
    )

    def validate_name(self, value):
        return normalize_team_name(value)

    def validate_institution(self, value):
        return require_non_empty(value, "Institution")

    def validate_leader_email(self, value):
        return normalize_email(value)

    def validate_member_email(self, value):
        return normalize_email(value)

    def validate(self, attrs):
        if not attrs.get("leader_id") and not attrs.get("leader_email"):
            raise serializers.ValidationError(
                {"leader_id": "A team leader (leader_id or leader_email) is required."}
            )
        return attrs


class AdminTeamUpdateSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    name = StrictStringField(max_length=150, required=False)
    institution = StrictStringField(max_length=200, required=False)
    approval_status = serializers.ChoiceField(
        choices=Team.ApprovalStatus.choices, required=False
    )
    assigned_volunteer_id = serializers.UUIDField(required=False, allow_null=True)

    def validate_name(self, value):
        cleaned = normalize_team_name(value)
        if not cleaned:
            raise serializers.ValidationError("Team name cannot be blank.")
        return cleaned

    def validate_institution(self, value):
        return require_non_empty(value, "Institution")

    def validate(self, attrs):
        if not attrs:
            raise serializers.ValidationError(
                {"non_field_errors": ["Provide at least one field to update."]}
            )
        return attrs


class AdminParticipantCreateSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    team_id = serializers.UUIDField()
    user_id = serializers.UUIDField(required=False, allow_null=True)
    full_name = StrictStringField(max_length=120, required=False)
    email = serializers.EmailField(required=False)
    usn = StrictStringField(max_length=20, required=False)
    department = StrictStringField(max_length=80, required=False)
    contact_number = StrictStringField(max_length=15, required=False)

    def validate_full_name(self, value):
        return require_non_empty(value, "Full name")

    def validate_email(self, value):
        return normalize_email(value)

    def validate_usn(self, value):
        cleaned = normalize_usn(value)
        if not cleaned:
            raise serializers.ValidationError("USN is required.")
        return cleaned

    def validate_department(self, value):
        return require_non_empty(value, "Department")

    def validate_contact_number(self, value):
        return validate_contact_number(value)

    def validate(self, attrs):
        if not attrs.get("user_id"):
            missing = [
                f
                for f in ("full_name", "email", "usn", "department", "contact_number")
                if not attrs.get(f)
            ]
            if missing:
                raise serializers.ValidationError(
                    {f: "This field is required." for f in missing}
                )
        return attrs


class AdminParticipantUpdateSerializer(VolunteerParticipantUpdateSerializer):
    move_to_team_id = serializers.UUIDField(required=False, allow_null=True)

    def validate(self, attrs):
        editable = {
            "full_name",
            "email",
            "usn",
            "department",
            "contact_number",
            "move_to_team_id",
        }
        if not any(field in attrs for field in editable):
            raise serializers.ValidationError(
                {"non_field_errors": ["Provide at least one participant field to update."]}
            )
        return attrs

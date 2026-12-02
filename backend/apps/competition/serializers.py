"""Canonical event/round serializers with server-side publish and time locks."""

from django.utils import timezone
from rest_framework import serializers

from apps.common.permissions import is_admin
from apps.teams.models import Team

from .models import Event, Match, Round, RoundCriteria, Topic


class EventSerializer(serializers.ModelSerializer):
    registration_is_open = serializers.BooleanField(read_only=True)

    class Meta:
        model = Event
        fields = [
            "id",
            "title",
            "description",
            "venue",
            "starts_at",
            "ends_at",
            "registration_closes_at",
            "registration_is_open",
            "is_completed",
            "currency",
        ]
        read_only_fields = fields


class RoundPublicSerializer(serializers.ModelSerializer):
    event_id = serializers.UUIDField(read_only=True)
    event_title = serializers.CharField(source="event.title", read_only=True)

    class Meta:
        model = Round
        fields = [
            "id",
            "event_id",
            "event_title",
            "name",
            "sequence",
            "description",
            "starts_at",
            "ends_at",
            "status",
            "is_scoring_open",
        ]
        read_only_fields = fields


class RoundCriterionSerializer(serializers.ModelSerializer):
    round_id = serializers.UUIDField(read_only=True)

    class Meta:
        model = RoundCriteria
        fields = [
            "id",
            "round_id",
            "criterion_key",
            "label",
            "max_score",
            "weight",
            "sort_order",
            "is_active",
        ]
        read_only_fields = fields


class RoundCriterionWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoundCriteria
        fields = [
            "criterion_key",
            "label",
            "max_score",
            "weight",
            "sort_order",
            "is_active",
        ]

    def validate_criterion_key(self, value):
        cleaned = value.strip().lower()
        if not cleaned:
            raise serializers.ValidationError("Criterion key is required.")
        round_obj = self.context.get("round") or getattr(self.instance, "round", None)
        if round_obj is not None:
            qs = RoundCriteria.objects.filter(round=round_obj, criterion_key__iexact=cleaned)
            if self.instance is not None:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError(
                    "A criterion with this key already exists for this round."
                )
        return cleaned

    def validate_label(self, value):
        cleaned = " ".join(value.strip().split())
        if not cleaned:
            raise serializers.ValidationError("Label is required.")
        return cleaned

    def validate_max_score(self, value):
        if value <= 0:
            raise serializers.ValidationError("Max score must be greater than zero.")
        return value

    def validate_weight(self, value):
        if value <= 0:
            raise serializers.ValidationError("Weight must be greater than zero.")
        return value


class EventWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = [
            "title",
            "description",
            "venue",
            "starts_at",
            "ends_at",
            "registration_closes_at",
            "is_completed",
            "currency",
        ]

    def validate_title(self, value):
        cleaned = " ".join(value.strip().split())
        if not cleaned:
            raise serializers.ValidationError("Event title is required.")
        return cleaned

    def validate_currency(self, value):
        cleaned = value.strip().upper()
        if len(cleaned) != 3:
            raise serializers.ValidationError("Currency must be a 3-letter ISO code.")
        return cleaned

    def validate(self, attrs):
        starts_at = attrs.get(
            "starts_at", getattr(self.instance, "starts_at", None) if self.instance else None
        )
        ends_at = attrs.get(
            "ends_at", getattr(self.instance, "ends_at", None) if self.instance else None
        )
        reg_closes = attrs.get(
            "registration_closes_at",
            getattr(self.instance, "registration_closes_at", None) if self.instance else None,
        )
        if starts_at and ends_at and ends_at <= starts_at:
            raise serializers.ValidationError({"ends_at": "End time must be after start time."})
        if starts_at and reg_closes and reg_closes > starts_at:
            raise serializers.ValidationError(
                {"registration_closes_at": "Registration deadline must be on or before start time."}
            )
        return attrs


class AdminRoundSerializer(serializers.ModelSerializer):
    event_id = serializers.UUIDField(read_only=True)
    event_title = serializers.CharField(source="event.title", read_only=True)
    topic_id = serializers.UUIDField(read_only=True, allow_null=True)
    topic_title = serializers.SerializerMethodField()
    criteria = RoundCriterionSerializer(many=True, read_only=True)

    class Meta:
        model = Round
        fields = [
            "id",
            "event_id",
            "event_title",
            "name",
            "sequence",
            "description",
            "topic_id",
            "topic_title",
            "starts_at",
            "ends_at",
            "status",
            "published_at",
            "is_scoring_open",
            "criteria",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields

    def get_topic_title(self, obj):
        return obj.topic.title if obj.topic_id and obj.topic else None


class RoundWriteSerializer(serializers.ModelSerializer):
    event_id = serializers.PrimaryKeyRelatedField(
        source="event",
        queryset=Event.objects.all(),
        write_only=True,
        required=False,
    )
    topic_id = serializers.PrimaryKeyRelatedField(
        source="topic", queryset=Topic.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Round
        fields = [
            "id",
            "event_id",
            "name",
            "sequence",
            "description",
            "topic_id",
            "starts_at",
            "ends_at",
            "status",
            "is_scoring_open",
            "published_at",
        ]
        read_only_fields = ["id", "published_at"]

    def _event(self, attrs):
        if "event" in attrs:
            return attrs["event"]
        return getattr(self.instance, "event", None) if self.instance else None

    def validate_name(self, value):
        value = " ".join(value.strip().split())
        if not value:
            raise serializers.ValidationError("Round name is required.")
        return value

    def validate(self, attrs):
        event = self._event(attrs)
        if event is None:
            raise serializers.ValidationError({"event_id": "An event is required."})

        name = attrs.get("name", getattr(self.instance, "name", None))
        sequence = attrs.get("sequence", getattr(self.instance, "sequence", None))
        name_qs = Round.objects.filter(event=event, name__iexact=name)
        sequence_qs = Round.objects.filter(event=event, sequence=sequence)
        if self.instance:
            name_qs = name_qs.exclude(pk=self.instance.pk)
            sequence_qs = sequence_qs.exclude(pk=self.instance.pk)
        if name_qs.exists():
            raise serializers.ValidationError({"name": "A round with this name already exists for this event."})
        if sequence_qs.exists():
            raise serializers.ValidationError({"sequence": "This sequence is already used for this event."})

        start = attrs.get("starts_at", getattr(self.instance, "starts_at", None) if self.instance else None)
        end = attrs.get("ends_at", getattr(self.instance, "ends_at", None) if self.instance else None)
        if start and end and end <= start:
            raise serializers.ValidationError({"ends_at": "End must be after start."})

        status = attrs.get("status", getattr(self.instance, "status", None) if self.instance else Round.Status.DRAFT)
        if status == Round.Status.PUBLISHED:
            for field in ("name", "sequence", "starts_at", "ends_at"):
                value = attrs.get(field, getattr(self.instance, field, None) if self.instance else None)
                if value in (None, ""):
                    raise serializers.ValidationError(
                        {field: "This field is required before publishing a round."}
                    )

        if attrs.get("is_scoring_open"):
            now = timezone.now()
            if start and now < start:
                raise serializers.ValidationError(
                    {"is_scoring_open": "Scoring cannot open before the round starts."}
                )
            if end and now > end:
                raise serializers.ValidationError(
                    {"is_scoring_open": "Scoring cannot open after the round ends."}
                )
            if status != Round.Status.PUBLISHED:
                raise serializers.ValidationError(
                    {"is_scoring_open": "Only a published round can accept scores."}
                )

        if self.instance:
            request = self.context.get("request")
            actor_is_super_admin = bool(
                request and is_admin(request.user) and getattr(request.user, "role", "SUPER_ADMIN") == "SUPER_ADMIN"
            )
            mutable_after_start = {"is_scoring_open"}
            if self.instance.has_started and not actor_is_super_admin:
                changed = {
                    field
                    for field in attrs
                    if field != "event" and attrs[field] != getattr(self.instance, field, None)
                }
                if changed - mutable_after_start:
                    raise serializers.ValidationError(
                        "Round details are locked after the scheduled start time."
                    )

        topic = attrs.get("topic", getattr(self.instance, "topic", None) if self.instance else None)
        if topic is not None and topic.event_id is not None and topic.event_id != event.pk:
            raise serializers.ValidationError(
                {"topic_id": "Selected topic belongs to a different event."}
            )

        attrs["event"] = event
        return attrs

    def create(self, validated_data):
        if validated_data.get("status") == Round.Status.PUBLISHED:
            validated_data["published_at"] = timezone.now()
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if (
            validated_data.get("status") == Round.Status.PUBLISHED
            and instance.published_at is None
        ):
            validated_data["published_at"] = timezone.now()
        return super().update(instance, validated_data)


class TopicSerializer(serializers.ModelSerializer):
    event_id = serializers.UUIDField(read_only=True, allow_null=True)
    event_title = serializers.SerializerMethodField()
    created_by_id = serializers.UUIDField(read_only=True, allow_null=True)
    created_by_name = serializers.SerializerMethodField()
    rounds_count = serializers.SerializerMethodField()

    class Meta:
        model = Topic
        fields = [
            "id",
            "event_id",
            "event_title",
            "title",
            "description",
            "status",
            "created_by_id",
            "created_by_name",
            "published_at",
            "rounds_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields

    def get_event_title(self, obj):
        return obj.event.title if obj.event_id and obj.event else None

    def get_created_by_name(self, obj):
        if obj.created_by_id and obj.created_by:
            return obj.created_by.full_name or obj.created_by.email
        return None

    def get_rounds_count(self, obj):
        return obj.round_set.count()


class TopicWriteSerializer(serializers.ModelSerializer):
    event_id = serializers.PrimaryKeyRelatedField(
        source="event",
        queryset=Event.objects.all(),
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Topic
        fields = ["event_id", "title", "description", "status"]

    def to_internal_value(self, data):
        if hasattr(data, "keys"):
            unknown = set(data) - set(self.fields)
            if unknown:
                raise serializers.ValidationError(
                    {"non_field_errors": [f"Unsupported field(s): {', '.join(sorted(unknown))}."]}
                )
        return super().to_internal_value(data)

    def validate_title(self, value):
        cleaned = " ".join(value.strip().split())
        if not cleaned:
            raise serializers.ValidationError("Topic title is required.")
        return cleaned

    def validate(self, attrs):
        event = attrs.get("event", getattr(self.instance, "event", None) if self.instance else None)
        title = attrs.get("title", getattr(self.instance, "title", None) if self.instance else None)
        qs = Topic.objects.filter(event=event, title__iexact=title)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                {"title": "A topic with this title already exists for this scope."}
            )
        return attrs

    def create(self, validated_data):
        if validated_data.get("status") == Topic.Status.PUBLISHED:
            validated_data["published_at"] = timezone.now()
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if (
            validated_data.get("status") == Topic.Status.PUBLISHED
            and instance.published_at is None
        ):
            validated_data["published_at"] = timezone.now()
        return super().update(instance, validated_data)


class MatchTeamSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Team
        fields = ["id", "name", "institution", "approval_status"]
        read_only_fields = fields


class AdminMatchSerializer(serializers.ModelSerializer):
    round_id = serializers.UUIDField(read_only=True)
    round_name = serializers.CharField(source="round.name", read_only=True)
    round_sequence = serializers.IntegerField(source="round.sequence", read_only=True)
    event_id = serializers.UUIDField(source="round.event_id", read_only=True)
    event_title = serializers.CharField(source="round.event.title", read_only=True)
    team_a = MatchTeamSummarySerializer(read_only=True)
    team_b = MatchTeamSummarySerializer(read_only=True)
    winner_team = MatchTeamSummarySerializer(read_only=True)
    scores_count = serializers.SerializerMethodField()

    class Meta:
        model = Match
        fields = [
            "id",
            "round_id",
            "round_name",
            "round_sequence",
            "event_id",
            "event_title",
            "team_a",
            "team_b",
            "scheduled_at",
            "status",
            "winner_team",
            "scores_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields

    def get_scores_count(self, obj):
        return obj.score_set.count()


class MatchWriteSerializer(serializers.ModelSerializer):
    round_id = serializers.PrimaryKeyRelatedField(
        source="round", queryset=Round.objects.select_related("event").all()
    )
    team_a_id = serializers.PrimaryKeyRelatedField(
        source="team_a",
        queryset=Team.objects.all(),
        required=False,
        allow_null=True,
    )
    team_b_id = serializers.PrimaryKeyRelatedField(
        source="team_b",
        queryset=Team.objects.all(),
        required=False,
        allow_null=True,
    )
    winner_team_id = serializers.PrimaryKeyRelatedField(
        source="winner_team",
        queryset=Team.objects.all(),
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Match
        fields = [
            "round_id",
            "team_a_id",
            "team_b_id",
            "scheduled_at",
            "status",
            "winner_team_id",
        ]

    def to_internal_value(self, data):
        if hasattr(data, "keys"):
            unknown = set(data) - set(self.fields)
            if unknown:
                raise serializers.ValidationError(
                    {"non_field_errors": [f"Unsupported field(s): {', '.join(sorted(unknown))}."]}
                )
        return super().to_internal_value(data)

    def validate(self, attrs):
        round_obj = attrs.get("round", getattr(self.instance, "round", None) if self.instance else None)
        if round_obj is None:
            raise serializers.ValidationError({"round_id": "A round is required."})

        team_a = attrs.get("team_a", getattr(self.instance, "team_a", None) if self.instance else None)
        team_b = attrs.get("team_b", getattr(self.instance, "team_b", None) if self.instance else None)
        winner = attrs.get(
            "winner_team",
            getattr(self.instance, "winner_team", None) if self.instance else None,
        )
        next_status = attrs.get(
            "status",
            getattr(self.instance, "status", Match.Status.SCHEDULED)
            if self.instance
            else Match.Status.SCHEDULED,
        )

        if team_a is not None and team_a.event_id != round_obj.event_id:
            raise serializers.ValidationError({"team_a_id": "Team A must belong to the round's event."})
        if team_b is not None and team_b.event_id != round_obj.event_id:
            raise serializers.ValidationError({"team_b_id": "Team B must belong to the round's event."})
        if team_a is not None and team_b is not None and team_a.pk == team_b.pk:
            raise serializers.ValidationError({"team_b_id": "Team A and Team B must be distinct teams."})

        if winner is not None:
            if winner.pk not in {team_a.pk if team_a else None, team_b.pk if team_b else None}:
                raise serializers.ValidationError(
                    {"winner_team_id": "Winner team must be one of the two assigned match teams."}
                )
            if next_status != Match.Status.COMPLETED:
                raise serializers.ValidationError(
                    {"winner_team_id": "A winner can only be recorded when match status is COMPLETED."}
                )
        return attrs

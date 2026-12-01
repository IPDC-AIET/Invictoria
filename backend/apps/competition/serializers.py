"""Canonical event/round serializers with server-side publish and time locks."""

from django.utils import timezone
from rest_framework import serializers

from apps.common.permissions import is_admin

from .models import Event, Round, Topic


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


class AdminRoundSerializer(serializers.ModelSerializer):
    event_id = serializers.UUIDField(read_only=True)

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
            "published_at",
            "is_scoring_open",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields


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

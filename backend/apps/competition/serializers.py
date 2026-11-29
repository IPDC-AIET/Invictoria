from django.utils import timezone
from rest_framework import serializers

from .models import Competition, Round


class RoundPublicSerializer(serializers.ModelSerializer):
    """Safe fields only — what Team Users are allowed to see."""

    class Meta:
        model = Round
        fields = ["id", "name", "sequence", "starts_at", "ends_at", "status"]


class CompetitionPublicSerializer(serializers.ModelSerializer):
    """Legacy serializer.

    TODO: Keep only if the lead approves an events table. Round linkage was removed
    because rounds are no longer competition-scoped in the DB schema.
    """

    rounds = serializers.SerializerMethodField()

    class Meta:
        model = Competition
        fields = ["id", "name", "description", "starts_at", "ends_at", "venue", "status", "rounds"]

    def get_rounds(self, obj):
        return []


class RoundWriteSerializer(serializers.ModelSerializer):
    """Admin input with serializer-level validation rules."""

    class Meta:
        model = Round
        fields = [
            "id",
            "name",
            "sequence",
            "description",
            "starts_at",
            "ends_at",
            "status",
            "published_at",
        ]
        read_only_fields = ["id", "published_at"]

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Round name is required.")
        qs = Round.objects.filter(name__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A round with this name already exists.")
        return value

    def validate_sequence(self, value):
        if value < 1:
            raise serializers.ValidationError("Sequence must be 1 or greater.")
        qs = Round.objects.filter(sequence=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("This sequence is already used.")
        return value

    def validate(self, attrs):
        start = attrs.get("starts_at", self.instance.starts_at if self.instance else None)
        end = attrs.get("ends_at", self.instance.ends_at if self.instance else None)
        if start and end and end <= start:
            raise serializers.ValidationError({"ends_at": "End must be after start."})

        effective_status = attrs.get("status", self.instance.status if self.instance else Round.Status.DRAFT)
        if effective_status == Round.Status.PUBLISHED:
            for field in ("name", "sequence", "starts_at", "ends_at"):
                value = attrs.get(field)
                if value is None and self.instance:
                    value = getattr(self.instance, field, None)
                if value in (None, ""):
                    raise serializers.ValidationError({field: "Required before publishing."})

        return attrs

    def _apply_published_at(self, instance, status_value):
        if status_value == Round.Status.PUBLISHED and instance.published_at is None:
            instance.published_at = timezone.now()
            instance.save(update_fields=["published_at", "updated_at"])
        return instance

    def create(self, validated_data):
        instance = super().create(validated_data)
        return self._apply_published_at(instance, instance.status)

    def update(self, instance, validated_data):
        instance = super().update(instance, validated_data)
        return self._apply_published_at(instance, instance.status)


class AdminRoundSerializer(serializers.ModelSerializer):
    """Admin-facing round representation with audit fields."""

    class Meta:
        model = Round
        fields = [
            "id",
            "name",
            "sequence",
            "description",
            "starts_at",
            "ends_at",
            "status",
            "published_at",
            "created_at",
            "updated_at",
        ]

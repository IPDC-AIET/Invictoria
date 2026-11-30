"""Score entry and privacy-safe read serializers."""

from rest_framework import serializers

from .models import AuthorizedScore, LeaderboardEntry, Score


class ScoreWriteSerializer(serializers.Serializer):
    team_id = serializers.UUIDField()
    round_id = serializers.UUIDField()
    criterion_id = serializers.UUIDField(required=False)
    criterion_key = serializers.CharField(required=False, max_length=80)
    points = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0, required=False)
    marks = serializers.DecimalField(
        source="points", max_digits=10, decimal_places=2, min_value=0, required=False
    )
    match_id = serializers.UUIDField(required=False, allow_null=True)
    feedback = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    def to_internal_value(self, data):
        if hasattr(data, "keys"):
            data = dict(data)
            if "criterion" in data and "criterion_key" not in data:
                data["criterion_key"] = data.pop("criterion")
            if "points" not in data and "marks" in data:
                data["points"] = data.pop("marks")
        return super().to_internal_value(data)

    def validate(self, attrs):
        # PATCH updates an existing score and only needs the changed fields;
        # creation always needs the full identity of the score.
        if self.instance is None or not self.partial:
            if not attrs.get("criterion_id") and not attrs.get("criterion_key"):
                raise serializers.ValidationError(
                    {"criterion_key": "criterion_id or criterion_key is required."}
                )
            if attrs.get("points") is None:
                raise serializers.ValidationError({"points": "A score value is required."})
        return attrs


class ScoreReadSerializer(serializers.ModelSerializer):
    team_id = serializers.UUIDField(read_only=True)
    round_id = serializers.UUIDField(read_only=True)
    criterion_id = serializers.UUIDField(read_only=True)

    class Meta:
        model = Score
        fields = (
            "id",
            "team_id",
            "round_id",
            "match_id",
            "criterion_id",
            "points",
            "feedback",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class LeaderboardSerializer(serializers.ModelSerializer):
    rank = serializers.IntegerField(source="rank_position", read_only=True)

    class Meta:
        model = LeaderboardEntry
        fields = ("rank", "team_id", "team_name", "status", "round_id", "event_id")
        read_only_fields = fields


class ExactScoreSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuthorizedScore
        fields = (
            "event_id",
            "round_id",
            "team_id",
            "team_name",
            "criterion_id",
            "criterion_label",
            "points",
            "feedback",
            "updated_at",
        )
        read_only_fields = fields

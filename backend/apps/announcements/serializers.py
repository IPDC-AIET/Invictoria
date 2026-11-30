"""Announcement serializers with server-controlled authorship/publish time."""

from django.utils import timezone
from rest_framework import serializers

from .models import Announcement


class AnnouncementSerializer(serializers.ModelSerializer):
    event_id = serializers.UUIDField(required=False, allow_null=True)

    class Meta:
        model = Announcement
        fields = [
            "id",
            "title",
            "body",
            "status",
            "published_at",
            "event_id",
            "audience",
            "author_user",
            "author_admin",
            "created_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "published_at",
            "author_user",
            "author_admin",
            "created_by",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {
            "title": {"required": True, "allow_blank": False, "max_length": 180},
            "body": {"required": True, "allow_blank": False},
        }

    def validate(self, attrs):
        attrs = super().validate(attrs)
        if attrs.get("status") == Announcement.Status.PUBLISHED:
            instance = self.instance
            published_at = getattr(instance, "published_at", None) if instance else None
            if not published_at:
                attrs["published_at"] = timezone.now()
        return attrs

"""Announcement serializers with server-controlled authorship/publish time."""

from django.utils import timezone
from rest_framework import serializers

from .models import Announcement


class AnnouncementSerializer(serializers.ModelSerializer):
    event_id = serializers.UUIDField(required=False, allow_null=True)
    event_title = serializers.SerializerMethodField()
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Announcement
        fields = [
            "id",
            "title",
            "body",
            "status",
            "published_at",
            "event_id",
            "event_title",
            "audience",
            "author_user",
            "author_admin",
            "author_name",
            "created_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "published_at",
            "event_title",
            "author_user",
            "author_admin",
            "author_name",
            "created_by",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {
            "title": {"required": True, "allow_blank": False, "max_length": 180},
            "body": {"required": True, "allow_blank": False},
        }

    def get_event_title(self, obj):
        return obj.event.title if obj.event_id and obj.event else None

    def get_author_name(self, obj):
        if obj.author_admin_id and obj.author_admin:
            return obj.author_admin.full_name or obj.author_admin.email
        if obj.author_user_id and obj.author_user:
            return obj.author_user.full_name
        if obj.created_by_id and obj.created_by:
            return obj.created_by.full_name or obj.created_by.email
        return None

    def validate(self, attrs):
        attrs = super().validate(attrs)
        if attrs.get("status") == Announcement.Status.PUBLISHED:
            instance = self.instance
            published_at = getattr(instance, "published_at", None) if instance else None
            if not published_at:
                attrs["published_at"] = timezone.now()
        return attrs

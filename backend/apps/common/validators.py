"""Small validation helpers shared by serializers across apps."""

from rest_framework import serializers


def normalize_email(value):
    return str(value).strip().lower()


def normalize_usn(value):
    return str(value).strip().upper()


def normalize_team_name(value):
    return " ".join(str(value).strip().split())


def require_non_empty(value, field_name):
    if not isinstance(value, str) or not value.strip():
        raise serializers.ValidationError(f"{field_name} is required.")
    return value.strip()


def validate_contact_number(value):
    value = str(value).strip()
    if not value.isdigit() or not 7 <= len(value) <= 15:
        raise serializers.ValidationError("Enter a valid contact number.")
    return value

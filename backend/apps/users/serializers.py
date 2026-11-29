from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from .models import User


class RegisterSerializer(serializers.ModelSerializer):
    # Declared explicitly so the uniqueness check runs on the normalized
    # value (DRF's implicit UniqueValidator would check the raw input first).
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, validators=[validate_password])

    class Meta:
        model = User
        fields = ["id", "email", "password", "first_name", "last_name", "role"]
        extra_kwargs = {"role": {"read_only": True}}

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with that email already exists.")
        return value

    def validate(self, attrs):
        # These fields are not in Meta.fields, but strip them explicitly so a
        # client can never influence role/staff/superuser status on register.
        for field in ("role", "is_staff", "is_superuser"):
            attrs.pop(field, None)
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(role=User.Role.TEAM_USER, **validated_data)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "role"]

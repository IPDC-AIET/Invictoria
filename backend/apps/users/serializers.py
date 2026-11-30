"""Auth and identity serializers for the canonical role model."""

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .admin_models import Admin
from .models import User


class RegisterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, validators=[validate_password])
    full_name = serializers.CharField(max_length=120)
    usn = serializers.CharField(max_length=20)
    department = serializers.CharField(max_length=80)
    contact_number = serializers.CharField(max_length=15)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "password",
            "full_name",
            "usn",
            "department",
            "contact_number",
            "role",
        ]
        extra_kwargs = {"role": {"read_only": True}, "id": {"read_only": True}}

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with that email already exists.")
        return value

    def validate_usn(self, value):
        value = value.strip().upper()
        if User.objects.filter(usn__iexact=value).exists():
            raise serializers.ValidationError("A user with that USN already exists.")
        return value

    def validate(self, attrs):
        for field in ("role", "is_active", "is_staff", "is_superuser"):
            attrs.pop(field, None)
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(role=User.Role.USER, **validated_data)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "full_name",
            "usn",
            "department",
            "contact_number",
            "role",
        ]
        read_only_fields = fields


class AdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Admin
        fields = ["id", "email", "full_name", "role"]
        read_only_fields = fields


class CustomTokenSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["actor_type"] = "user"
        token["role"] = getattr(user, "role", "USER")
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["token_type"] = "Bearer"
        data["user"] = UserSerializer(self.user).data
        return data


class AdminLoginSerializer(TokenObtainPairSerializer):
    """Issue JWTs for the separate canonical admins table."""

    def validate(self, attrs):
        email = str(attrs.get("email") or "").strip().lower()
        password = attrs.get("password")

        admin = Admin.objects.filter(email__iexact=email).first()
        if not admin or not password or not admin.check_password(password):
            raise AuthenticationFailed("Unable to log in with provided credentials.")
        if not admin.is_active:
            raise AuthenticationFailed("Admin account is disabled.")

        self.user = admin
        refresh = self.get_token(admin)
        return {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "token_type": "Bearer",
            "user": AdminSerializer(admin).data,
        }

    @classmethod
    def get_token(cls, admin):
        token = super().get_token(admin)
        token["actor_type"] = "admin"
        token["role"] = admin.role
        return token

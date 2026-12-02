"""Auth and identity serializers for the canonical role model."""

from typing import Optional

from django.apps import apps
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.exceptions import AuthenticationFailed, TokenError
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer, TokenRefreshSerializer
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken

from apps.common.models import AuditLog
from apps.common.services import record_audit
from apps.common.validators import (
    normalize_email,
    normalize_usn,
    require_non_empty,
    validate_contact_number,
)

from .admin_models import Admin
from .models import User

PROFILE_EDIT_AUDIT_ACTION = "USER_PROFILE_ONE_TIME_EDIT"


def has_used_one_time_profile_edit(user) -> bool:
    """Return True if the user has already used their single profile edit."""
    user_pk = getattr(user, "pk", None)
    if not user_pk or isinstance(user, Admin):
        return False
    return AuditLog.objects.filter(
        action=PROFILE_EDIT_AUDIT_ACTION, target_user_id=user_pk
    ).exists()


def _is_unclaimed_provisioned_user(user) -> bool:
    if user is None:
        return False
    has_provisioned = AuditLog.objects.filter(
        action="PARTICIPANT_PROVISIONED", target_user_id=user.pk
    ).exists()
    if not has_provisioned:
        return False
    return not AuditLog.objects.filter(
        action="PARTICIPANT_CLAIMED", target_user_id=user.pk
    ).exists()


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
        if Admin.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with that email already exists.")
        existing = User.objects.filter(email__iexact=value).first()
        if existing is not None and not _is_unclaimed_provisioned_user(existing):
            raise serializers.ValidationError("A user with that email already exists.")
        return value

    def validate_usn(self, value):
        value = value.strip().upper()
        existing = User.objects.filter(usn__iexact=value).first()
        if existing is not None:
            submitted_email = str(self.initial_data.get("email", "")).strip().lower()
            if not (
                submitted_email
                and existing.email.lower() == submitted_email
                and _is_unclaimed_provisioned_user(existing)
            ):
                raise serializers.ValidationError("A user with that USN already exists.")
        return value

    def validate(self, attrs):
        for field in ("role", "is_active", "is_staff", "is_superuser"):
            attrs.pop(field, None)
        existing = User.objects.filter(email__iexact=attrs["email"]).first()
        if existing is not None:
            if not _is_unclaimed_provisioned_user(existing) or (
                not existing.usn.startswith("PEND-")
                and existing.usn.upper() != attrs["usn"].upper()
            ):
                raise serializers.ValidationError(
                    {"email": "A user with that email already exists."}
                )
            attrs["_claim_user"] = existing
        return attrs

    def create(self, validated_data):
        claim_user = validated_data.pop("_claim_user", None)
        if claim_user is not None:
            claim_user.full_name = validated_data["full_name"]
            claim_user.usn = validated_data["usn"]
            claim_user.department = validated_data["department"]
            claim_user.contact_number = validated_data["contact_number"]
            claim_user.set_password(validated_data["password"])
            claim_user.save()
            record_audit(
                claim_user,
                "PARTICIPANT_CLAIMED",
                target_user=claim_user,
                changes={"usn": claim_user.usn},
            )
            return claim_user
        return User.objects.create_user(role=User.Role.USER, **validated_data)


class UserSerializer(serializers.ModelSerializer):
    team_id = serializers.SerializerMethodField()
    profile_edited = serializers.SerializerMethodField()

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
            "team_id",
            "profile_edited",
        ]
        read_only_fields = fields

    def get_team_id(self, obj) -> Optional[str]:
        from apps.teams.services import get_team_for_user

        team = get_team_for_user(obj)
        return str(team.pk) if team else None

    def get_profile_edited(self, obj) -> bool:
        return has_used_one_time_profile_edit(obj)


class UserProfileUpdateSerializer(serializers.ModelSerializer):
    """One-time participant profile update serializer (email & role stay immutable)."""

    full_name = serializers.CharField(max_length=120, required=False)
    usn = serializers.CharField(max_length=20, required=False)
    department = serializers.CharField(max_length=80, required=False)
    contact_number = serializers.CharField(max_length=15, required=False)

    class Meta:
        model = User
        fields = ["full_name", "usn", "department", "contact_number"]

    def validate_full_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Full name cannot be blank.")
        return cleaned

    def validate_usn(self, value):
        cleaned = value.strip().upper()
        if not cleaned:
            raise serializers.ValidationError("USN cannot be blank.")
        qs = User.objects.filter(usn__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A user with that USN already exists.")
        return cleaned

    def validate_department(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Department cannot be blank.")
        return cleaned

    def validate_contact_number(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Contact number cannot be blank.")
        return cleaned

    def validate(self, attrs):
        if not attrs:
            raise serializers.ValidationError(
                {"detail": "Provide at least one profile field to update."}
            )
        if self.instance is not None:
            has_change = any(
                getattr(self.instance, field) != value for field, value in attrs.items()
            )
            if not has_change:
                raise serializers.ValidationError(
                    {"detail": "Update at least one detail before saving."}
                )
        return attrs


class AdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Admin
        fields = ["id", "email", "full_name", "role"]
        read_only_fields = fields


class AdminUserSerializer(serializers.ModelSerializer):
    """Admin-facing user representation including assigned volunteer teams and team membership."""

    assigned_teams = serializers.SerializerMethodField()
    assigned_teams_count = serializers.SerializerMethodField()
    team_id = serializers.SerializerMethodField()
    team_name = serializers.SerializerMethodField()
    team_role = serializers.SerializerMethodField()
    identifier = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "identifier",
            "email",
            "full_name",
            "usn",
            "department",
            "contact_number",
            "role",
            "is_active",
            "team_id",
            "team_name",
            "team_role",
            "assigned_teams_count",
            "assigned_teams",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields

    def _get_team(self, obj):
        if not hasattr(obj, "_cached_team"):
            from apps.teams.services import get_team_for_user

            obj._cached_team = get_team_for_user(obj)
        return obj._cached_team

    def get_identifier(self, obj) -> str:
        return str(obj.pk).split("-")[0].upper()

    def get_team_id(self, obj) -> Optional[str]:
        team = self._get_team(obj)
        return str(team.pk) if team else None

    def get_team_name(self, obj) -> Optional[str]:
        team = self._get_team(obj)
        return team.name if team else None

    def get_team_role(self, obj) -> Optional[str]:
        team = self._get_team(obj)
        if team is None:
            return None
        return "LEADER" if team.leader_id == obj.pk else "MEMBER_2"

    def get_assigned_teams(self, obj):
        if obj.role != User.Role.VOLUNTEER:
            return []
        teams = obj.assigned_teams.select_related("event").order_by("name")
        return [
            {
                "id": str(team.pk),
                "name": team.name,
                "institution": team.institution,
                "team_size": team.team_size,
                "approval_status": team.approval_status,
                "event_id": str(team.event_id),
                "event_title": team.event.title if team.event else None,
            }
            for team in teams
        ]

    def get_assigned_teams_count(self, obj) -> int:
        if obj.role != User.Role.VOLUNTEER:
            return 0
        return obj.assigned_teams.count()


class AdminUserCreateSerializer(serializers.Serializer):
    """Admin-only user creation serializer (USER or VOLUNTEER)."""

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, validators=[validate_password])
    full_name = serializers.CharField(max_length=120)
    usn = serializers.CharField(max_length=20)
    department = serializers.CharField(max_length=80)
    contact_number = serializers.CharField(max_length=15)
    role = serializers.ChoiceField(
        choices=[User.Role.USER, User.Role.VOLUNTEER],
        default=User.Role.USER,
    )
    is_active = serializers.BooleanField(default=True)

    def to_internal_value(self, data):
        if hasattr(data, "keys"):
            unknown = set(data) - set(self.fields)
            if unknown:
                raise serializers.ValidationError(
                    {"non_field_errors": [f"Unsupported field(s): {', '.join(sorted(unknown))}."]}
                )
        return super().to_internal_value(data)

    def validate_email(self, value):
        cleaned = normalize_email(value)
        if (
            Admin.objects.filter(email__iexact=cleaned).exists()
            or User.objects.filter(email__iexact=cleaned).exists()
        ):
            raise serializers.ValidationError("A user with that email already exists.")
        return cleaned

    def validate_full_name(self, value):
        return require_non_empty(value, "Full name")

    def validate_usn(self, value):
        cleaned = normalize_usn(value)
        if not cleaned:
            raise serializers.ValidationError("USN is required.")
        if User.objects.filter(usn__iexact=cleaned).exists():
            raise serializers.ValidationError("A user with that USN already exists.")
        return cleaned

    def validate_department(self, value):
        return require_non_empty(value, "Department")

    def validate_contact_number(self, value):
        return validate_contact_number(value)

    def validate(self, attrs):
        if attrs.get("role") == User.Role.VOLUNTEER and not attrs.get("is_active", True):
            raise serializers.ValidationError(
                {"role": "Inactive users cannot be created as volunteers."}
            )
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class AdminUserUpdateSerializer(serializers.Serializer):
    """Admin-only user profile and active-status update serializer."""

    email = serializers.EmailField(required=False)
    full_name = serializers.CharField(max_length=120, required=False)
    usn = serializers.CharField(max_length=20, required=False)
    department = serializers.CharField(max_length=80, required=False)
    contact_number = serializers.CharField(max_length=15, required=False)
    is_active = serializers.BooleanField(required=False)

    def to_internal_value(self, data):
        if hasattr(data, "keys"):
            unknown = set(data) - set(self.fields)
            if unknown:
                raise serializers.ValidationError(
                    {"non_field_errors": [f"Unsupported field(s): {', '.join(sorted(unknown))}."]}
                )
        return super().to_internal_value(data)

    def validate_email(self, value):
        cleaned = normalize_email(value)
        if Admin.objects.filter(email__iexact=cleaned).exists():
            raise serializers.ValidationError("A user with that email already exists.")
        qs = User.objects.filter(email__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A user with that email already exists.")
        return cleaned

    def validate_full_name(self, value):
        return require_non_empty(value, "Full name")

    def validate_usn(self, value):
        cleaned = normalize_usn(value)
        if not cleaned:
            raise serializers.ValidationError("USN cannot be blank.")
        qs = User.objects.filter(usn__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A user with that USN already exists.")
        return cleaned

    def validate_department(self, value):
        return require_non_empty(value, "Department")

    def validate_contact_number(self, value):
        return validate_contact_number(value)

    def validate(self, attrs):
        if not attrs:
            raise serializers.ValidationError(
                {"non_field_errors": ["Provide at least one field to update."]}
            )
        return attrs



class AdminUserRoleUpdateSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=User.Role.choices)

    def to_internal_value(self, data):
        if hasattr(data, "keys"):
            unknown = set(data) - set(self.fields)
            if unknown:
                raise serializers.ValidationError(
                    {"non_field_errors": [f"Unsupported field(s): {', '.join(sorted(unknown))}."]}
                )
        return super().to_internal_value(data)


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
        if admin.role not in {Admin.Role.ADMIN, Admin.Role.SUPER_ADMIN}:
            raise AuthenticationFailed("Only administrator accounts may sign in.")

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
        # Build the token directly instead of calling RefreshToken.for_user().
        # With the token_blacklist app enabled (production) for_user() writes an
        # OutstandingToken row whose user FK points at the canonical users table;
        # an admin id is not a user id, so that insert crashes the login with a
        # 500. Logout still blacklists admin tokens: BlacklistMixin.blacklist()
        # tolerates a user id that is absent from the users table.
        token = RefreshToken()
        token[api_settings.USER_ID_CLAIM] = str(getattr(admin, api_settings.USER_ID_FIELD))
        token["actor_type"] = "admin"
        token["role"] = admin.role
        return token


class LogoutSerializer(serializers.Serializer):
    """Request body for revoking a refresh token."""

    refresh = serializers.CharField(write_only=True)


class InvictoriaTokenRefreshSerializer(TokenRefreshSerializer):
    """Refresh tokens for both canonical identity tables."""

    def validate(self, attrs):
        try:
            refresh = RefreshToken(attrs["refresh"])
            if apps.is_installed("rest_framework_simplejwt.token_blacklist"):
                refresh.check_blacklist()
        except (KeyError, TokenError) as exc:
            raise AuthenticationFailed("Invalid or expired refresh token.") from exc

        actor_type = refresh.get("actor_type", "user")
        user_id = refresh.get("user_id")
        if not user_id:
            raise AuthenticationFailed("Token contains no user identifier.")

        if actor_type == "admin":
            token_role = refresh.get("role")
            if token_role not in {Admin.Role.ADMIN, Admin.Role.SUPER_ADMIN}:
                raise AuthenticationFailed("Only administrator tokens can be refreshed.")
            admin = Admin.objects.filter(
                pk=user_id, is_active=True, role=token_role
            ).first()
            if admin is None:
                raise AuthenticationFailed("Administrator account not found, inactive, or role changed.")
        else:
            user = User.objects.filter(pk=user_id, is_active=True).first()
            if user is None:
                raise AuthenticationFailed("User account not found or inactive.")

        # Refresh tokens are intentionally not rotated or re-blacklisted here;
        # explicit logout is the only endpoint that invalidates a refresh token.
        return {"access": str(refresh.access_token)}

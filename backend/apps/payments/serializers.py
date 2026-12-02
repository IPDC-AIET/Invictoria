"""Payment serializers: server-owned amounts, private proof uploads."""

from typing import Optional

from django.conf import settings
from django.urls import reverse
from PIL import Image
from rest_framework import serializers

from .models import MemberPayment, PaymentConfig
from .services import UTR_ONLY_PROOF_PATH


class PaymentConfigSerializer(serializers.ModelSerializer):
    event_id = serializers.UUIDField(read_only=True)
    event_title = serializers.CharField(source="event.title", read_only=True)
    event_is_completed = serializers.BooleanField(source="event.is_completed", read_only=True)
    amount = serializers.SerializerMethodField()
    qr_image_url = serializers.SerializerMethodField()

    class Meta:
        model = PaymentConfig
        fields = (
            "id",
            "event_id",
            "event_title",
            "event_is_completed",
            "payment_type",
            "amount",
            "amount_paise",
            "currency",
            "payee_upi_id",
            "payee_name",
            "qr_image_path",
            "qr_image_url",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    def get_amount(self, obj) -> str:
        return f"{obj.amount_paise / 100:.2f}"

    def get_qr_image_url(self, obj) -> Optional[str]:
        if not obj.qr_image_path:
            return None
        request = self.context.get("request")
        path = reverse("payment-qr-image", args=[obj.pk])
        return request.build_absolute_uri(path) if request else path


class MemberPaymentSerializer(serializers.ModelSerializer):
    proof_url = serializers.SerializerMethodField()
    payment_type = serializers.CharField(read_only=True)
    team_id = serializers.UUIDField(read_only=True)
    user_id = serializers.UUIDField(read_only=True)
    team_name = serializers.SerializerMethodField()
    user_name = serializers.SerializerMethodField()
    event_title = serializers.SerializerMethodField()

    class Meta:
        model = MemberPayment
        fields = (
            "id",
            "team_id",
            "team_name",
            "user_id",
            "user_name",
            "event_title",
            "payment_type",
            "amount_paise",
            "proof_amount_paise",
            "currency",
            "status",
            "payment_reference",
            "submitted_at",
            "reviewed_at",
            "rejection_reason",
            "proof_url",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    def get_proof_url(self, obj) -> Optional[str]:
        if not obj.proof_path or obj.proof_path == UTR_ONLY_PROOF_PATH:
            return None
        request = self.context.get("request")
        path = reverse("admin-payment-proof", args=[obj.pk])
        return request.build_absolute_uri(path) if request else path

    def get_team_name(self, obj) -> Optional[str]:
        team = getattr(obj, "team", None)
        return getattr(team, "name", None)

    def get_user_name(self, obj) -> Optional[str]:
        user = getattr(obj, "user", None)
        return getattr(user, "full_name", None)

    def get_event_title(self, obj) -> Optional[str]:
        event = getattr(obj, "event", None)
        return getattr(event, "title", None)


class AdminMemberPaymentSerializer(MemberPaymentSerializer):
    """Admin-only payment output.

    Adds SAFE participant/team identity required for admin review while
    preserving every `MemberPaymentSerializer` field. Never exposes
    `password`/`password_hash`, proof `proof_path`, proof-owner private data,
    or any unnecessary user field. Participant `id`/`full_name`/`email`/`usn`
    and team `id`/`name`/`institution` are non-sensitive admin-review data.
    """

    participant_id = serializers.SerializerMethodField()
    participant_name = serializers.SerializerMethodField()
    participant_email = serializers.SerializerMethodField()
    participant_usn = serializers.SerializerMethodField()
    proof_owner_name = serializers.SerializerMethodField()
    team_id = serializers.SerializerMethodField()
    team_name = serializers.SerializerMethodField()
    team_institution = serializers.SerializerMethodField()

    class Meta(MemberPaymentSerializer.Meta):
        fields = MemberPaymentSerializer.Meta.fields + (
            "participant_id",
            "participant_name",
            "participant_email",
            "participant_usn",
            "proof_owner_name",
            "team_id",
            "team_name",
            "team_institution",
        )
        read_only_fields = fields

    def get_participant_id(self, obj) -> Optional[str]:
        return str(obj.user_id) if obj.user_id else None

    def get_participant_name(self, obj) -> Optional[str]:
        return obj.user.full_name if obj.user_id else None

    def get_participant_email(self, obj) -> Optional[str]:
        return obj.user.email if obj.user_id else None

    def get_participant_usn(self, obj) -> Optional[str]:
        return obj.user.usn if obj.user_id else None

    def get_proof_owner_name(self, obj) -> Optional[str]:
        return obj.proof_owner.full_name if obj.proof_owner_id else None

    def get_team_id(self, obj) -> Optional[str]:
        return str(obj.team_id) if obj.team_id else None

    def get_team_name(self, obj) -> Optional[str]:
        return obj.team.name if obj.team_id else None

    def get_team_institution(self, obj) -> Optional[str]:
        return obj.team.institution if obj.team_id else None


def validate_uploaded_image(uploaded):
    max_bytes = settings.PAYMENT_PROOF_MAX_SIZE_MB * 1024 * 1024
    if uploaded.size > max_bytes:
        raise serializers.ValidationError(
            f"Image must be at most {settings.PAYMENT_PROOF_MAX_SIZE_MB} MB."
        )
    content_type = (getattr(uploaded, "content_type", "") or "").lower()
    allowed_types = {t.lower() for t in settings.PAYMENT_PROOF_ALLOWED_TYPES}
    if "image/jpeg" in allowed_types:
        allowed_types.add("image/jpg")
    if content_type not in allowed_types:
        raise serializers.ValidationError(
            "Only JPEG, PNG, and WEBP images are accepted."
        )
    try:
        image = Image.open(uploaded)
        image.verify()
    except Exception as exc:  # Pillow raises several distinct exception types.
        raise serializers.ValidationError("Uploaded file is not a valid image.") from exc
    finally:
        uploaded.seek(0)
    return uploaded


class SubmitProofSerializer(serializers.Serializer):
    proof_image = serializers.ImageField(required=False, allow_null=True)
    payment_reference = serializers.CharField(
        required=False, allow_blank=True, max_length=120
    )

    def validate_proof_image(self, uploaded):
        if uploaded is None:
            return None
        return validate_uploaded_image(uploaded)

    def validate(self, attrs):
        proof_image = attrs.get("proof_image")
        payment_reference = (attrs.get("payment_reference") or "").strip()
        if not proof_image and not payment_reference:
            raise serializers.ValidationError(
                {"payment_reference": "Enter a UPI / transaction reference (UTR)."}
            )
        return attrs


class PaymentConfigQrUploadSerializer(serializers.Serializer):
    qr_image = serializers.ImageField(required=True)

    def validate_qr_image(self, uploaded):
        return validate_uploaded_image(uploaded)


class RejectPaymentSerializer(serializers.Serializer):
    reason = serializers.CharField(required=True, allow_blank=False, max_length=500)


class PaymentConfigUpdateSerializer(serializers.ModelSerializer):
    qr_image_path = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = PaymentConfig
        fields = (
            "amount_paise",
            "qr_image_path",
            "payee_upi_id",
            "payee_name",
            "is_active",
        )

    def validate_amount_paise(self, value):
        if value <= 0:
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value

    def validate_qr_image_path(self, value):
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if cleaned.startswith("/") or ".." in cleaned.split("/"):
            raise serializers.ValidationError("QR image path must be a safe relative path.")
        if not cleaned.startswith("payment-qr/"):
            raise serializers.ValidationError("QR image path must stay inside payment-qr/.")
        return cleaned


class MyPaymentStatusSerializer(serializers.Serializer):
    """Authoritative team approval + payment snapshot for the current user."""

    team_id = serializers.UUIDField(allow_null=True)
    team_approval_status = serializers.CharField(allow_null=True)
    payment_verified = serializers.BooleanField()
    active_status = serializers.CharField()
    can_resubmit = serializers.BooleanField()
    payments = MemberPaymentSerializer(many=True)


class TicketSerializer(serializers.Serializer):
    """Confirmed participation ticket returned after payment verification."""

    ticket_id = serializers.CharField()
    status = serializers.CharField()
    event = serializers.CharField()
    event_id = serializers.UUIDField()
    team = serializers.CharField()
    team_id = serializers.UUIDField()
    members = serializers.ListField(child=serializers.CharField())
    team_approval_status = serializers.CharField()
    issued_at = serializers.DateTimeField()


class PaymentDecisionSerializer(serializers.Serializer):
    """Response for idempotent approve/reject decisions."""

    status = serializers.CharField()
    payment_id = serializers.UUIDField()
    already_verified = serializers.BooleanField(required=False)

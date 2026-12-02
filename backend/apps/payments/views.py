"""Manual QR payment endpoints: server-managed config, private proof, admin review."""

from django.db.models import F, Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import serializers, status
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.common.exceptions import Conflict
from apps.common.permissions import IsAdmin, IsParticipant, is_admin, is_team_member
from apps.common.services import record_audit
from apps.competition.models import Event

from .models import MemberPayment, PaymentConfig
from .serializers import (
    AdminMemberPaymentSerializer,
    MemberPaymentSerializer,
    MyPaymentStatusSerializer,
    PaymentConfigQrUploadSerializer,
    PaymentConfigSerializer,
    PaymentConfigUpdateSerializer,
    PaymentDecisionSerializer,
    RejectPaymentSerializer,
    SubmitProofSerializer,
    TicketSerializer,
)
from .services import (
    UTR_ONLY_PROOF_PATH,
    PaymentStateError,
    approve_payment,
    current_event,
    get_payment_config,
    get_user_payment_state,
    reject_payment,
    submit_proof,
    ticket_for_user,
)
from .storage import PROOF_FOLDER, QR_FOLDER, file_response_for, store_qr_image


def _state_error(exc):
    return Conflict(str(exc))


class PaymentConfigView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = PaymentConfigSerializer

    @extend_schema(
        summary="Get server-managed QR payment configuration",
        tags=["Payments"],
        responses={200: PaymentConfigSerializer},
    )
    def get(self, request):
        event_id = request.query_params.get("event_id")
        event = current_event() if not event_id else get_object_or_404(Event, pk=event_id)
        payment_type = request.query_params.get("payment_type", PaymentConfig.PaymentType.SOLO)
        try:
            config = get_payment_config(event, payment_type)
        except PaymentStateError as exc:
            raise _state_error(exc) from exc
        payee_upi_id = (config.payee_upi_id or "").strip()
        if not payee_upi_id or payee_upi_id.lower() == "invictoria-demo@upi":
            raise Conflict(
                "Official payment details are not configured for this event yet."
            )
        return Response(
            PaymentConfigSerializer(config, context={"request": request}).data
        )


class AdminPaymentConfigListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = PaymentConfigSerializer

    @extend_schema(
        summary="List payment configs",
        tags=["Payments"],
        operation_id="v1_admin_payment_config_list",
        responses={200: PaymentConfigSerializer(many=True)},
    )
    def get(self, request):
        event_id = (request.query_params.get("event_id") or "").strip()
        if event_id.lower() == "all":
            configs = PaymentConfig.objects.select_related("event").order_by(
                "event__is_completed", "-event__starts_at", "payment_type"
            )
            return Response(
                PaymentConfigSerializer(configs, many=True, context={"request": request}).data
            )
        if event_id:
            event = get_object_or_404(Event, pk=event_id)
        else:
            from apps.competition.views import current_event as competition_current_event

            event = competition_current_event() or Event.objects.order_by("-starts_at", "-created_at").first()
            if event is None:
                return Response([])
        configs = PaymentConfig.objects.filter(event=event).select_related("event")
        return Response(
            PaymentConfigSerializer(configs, many=True, context={"request": request}).data
        )


class AdminPaymentConfigDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = PaymentConfigSerializer

    @extend_schema(
        summary="Retrieve a payment config",
        tags=["Payments"],
        operation_id="v1_admin_payment_config_retrieve",
        responses={200: PaymentConfigSerializer},
    )
    def get(self, request, pk):
        config = get_object_or_404(PaymentConfig, pk=pk)
        return Response(
            PaymentConfigSerializer(config, context={"request": request}).data
        )

    @extend_schema(
        summary="Update a payment config",
        tags=["Payments"],
        operation_id="v1_admin_payment_config_partial_update",
        request=PaymentConfigUpdateSerializer,
        responses={200: PaymentConfigSerializer},
    )
    def patch(self, request, pk):
        config = get_object_or_404(PaymentConfig, pk=pk)
        serializer = PaymentConfigUpdateSerializer(config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        record_audit(
            request.user,
            "PAYMENT_CONFIG_UPDATED",
            changes={
                key: str(value) for key, value in serializer.validated_data.items()
            },
        )
        return Response(
            PaymentConfigSerializer(config, context={"request": request}).data
        )


class AdminPaymentConfigQrUploadView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = PaymentConfigQrUploadSerializer
    parser_classes = [MultiPartParser, FormParser]

    @extend_schema(
        summary="Upload a QR image for a payment configuration tier (ADMIN only)",
        tags=["Payments"],
        request=PaymentConfigQrUploadSerializer,
        responses={200: PaymentConfigSerializer},
    )
    def post(self, request, pk):
        config = get_object_or_404(PaymentConfig.objects.select_related("event"), pk=pk)
        serializer = PaymentConfigQrUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        path = store_qr_image(serializer.validated_data["qr_image"], config.pk)
        config.qr_image_path = path
        config.save(update_fields=["qr_image_path", "updated_at"])
        record_audit(
            request.user,
            "PAYMENT_CONFIG_UPDATED",
            changes={"payment_config_id": str(config.pk), "qr_image_updated": True},
        )
        return Response(
            PaymentConfigSerializer(config, context={"request": request}).data
        )


class PaymentQRImageView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = serializers.Serializer

    @extend_schema(
        summary="Download the configured QR image",
        tags=["Payments"],
        responses={200: OpenApiResponse(description="QR image file.")},
    )
    def get(self, request, pk):
        config = get_object_or_404(PaymentConfig, pk=pk)
        return file_response_for(config.qr_image_path, QR_FOLDER, filename="payment-qr")


class SubmitProofView(APIView):
    permission_classes = [IsAuthenticated, IsParticipant]
    serializer_class = SubmitProofSerializer
    parser_classes = [MultiPartParser, FormParser]
    throttle_scope = "upload"
    throttle_classes = [ScopedRateThrottle]

    @extend_schema(
        summary="Upload manual payment proof",
        tags=["Payments"],
        request=SubmitProofSerializer,
        responses={201: MemberPaymentSerializer, 409: OpenApiResponse(description="Conflict")},
    )
    def post(self, request):
        serializer = SubmitProofSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            payment = submit_proof(
                request.user,
                serializer.validated_data.get("proof_image"),
                serializer.validated_data.get("payment_reference"),
            )
        except PaymentStateError as exc:
            raise _state_error(exc) from exc
        return Response(
            MemberPaymentSerializer(payment, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class MyPaymentStatusView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = MyPaymentStatusSerializer

    @extend_schema(
        summary="Get my payment status",
        tags=["Payments"],
        responses={200: MyPaymentStatusSerializer},
    )
    def get(self, request):
        try:
            state = get_user_payment_state(request.user)
        except PaymentStateError as exc:
            raise _state_error(exc) from exc
        rows = MemberPaymentSerializer(state["rows"], many=True, context={"request": request}).data
        return Response(
            {
                "team_id": str(state["team"].pk) if state["team"] else None,
                "team_approval_status": state["team"].approval_status if state["team"] else None,
                "payment_verified": state["payment_verified"],
                "active_status": state["active_row"].status if state["active_row"] else "NOT_SUBMITTED",
                "can_resubmit": bool(
                    state["active_row"] is None
                    and any(
                        row.user_id == request.user.pk
                        and row.status == MemberPayment.Status.REJECTED
                        for row in state["rows"]
                    )
                ),
                "payments": rows,
            }
        )


class MyTicketView(APIView):
    permission_classes = [IsAuthenticated, IsParticipant]
    serializer_class = TicketSerializer

    @extend_schema(
        summary="Get my confirmed ticket",
        tags=["Payments"],
        responses={200: TicketSerializer},
    )
    def get(self, request):
        try:
            return Response(ticket_for_user(request.user))
        except PaymentStateError as exc:
            raise _state_error(exc) from exc


class MyPaymentProofView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = serializers.Serializer

    @extend_schema(
        summary="Download my team's uploaded payment proof",
        tags=["Payments"],
        responses={200: OpenApiResponse(description="Private payment proof image file.")},
    )
    def get(self, request, pk):
        payment = get_object_or_404(
            MemberPayment.objects.select_related("team"), pk=pk
        )
        allowed = (
            is_admin(request.user)
            or payment.user_id == request.user.pk
            or payment.proof_owner_id == request.user.pk
            or is_team_member(request.user, payment.team)
        )
        if not allowed:
            raise PermissionDenied("You may not view this payment proof.")
        if not payment.proof_path or payment.proof_path == UTR_ONLY_PROOF_PATH:
            raise NotFound("No proof was submitted for this payment.")
        return file_response_for(
            payment.proof_path,
            PROOF_FOLDER,
            filename=f"payment-proof-{payment.pk}",
        )


class AdminPaymentListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = AdminMemberPaymentSerializer

    @extend_schema(
        summary="List payment submissions",
        tags=["Payments"],
        operation_id="v1_admin_payments_list",
        responses={
            200: OpenApiResponse(
                response=AdminMemberPaymentSerializer(many=True),
                description="Paginated payment submissions.",
            )
        },
    )
    def get(self, request):
        payments = MemberPayment.objects.select_related(
            "team", "user", "reviewed_by_admin", "proof_owner"
        ).order_by(
            # Newly submitted proofs appear first; unpaid obligations follow.
            F("submitted_at").desc(nulls_last=True),
            "-created_at",
        )
        status_filter = request.query_params.get("status")
        if status_filter:
            payments = payments.filter(status=status_filter)
        event_id = request.query_params.get("event_id")
        if event_id:
            payments = payments.filter(event_id=event_id)
        payment_type = request.query_params.get("payment_type")
        if payment_type:
            payments = payments.filter(payment_type=payment_type)
        search = request.query_params.get("search")
        if search:
            payments = payments.filter(
                Q(payment_reference__icontains=search)
                | Q(user__full_name__icontains=search)
                | Q(user__email__icontains=search)
                | Q(team__name__icontains=search)
            )
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(payments, request, view=self)
        return paginator.get_paginated_response(
            AdminMemberPaymentSerializer(page, many=True, context={"request": request}).data
        )


class AdminPaymentDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = AdminMemberPaymentSerializer

    @extend_schema(
        summary="Get payment submission detail",
        tags=["Payments"],
        operation_id="v1_admin_payments_retrieve",
        responses={200: MemberPaymentSerializer},
    )
    def get(self, request, pk):
        payment = get_object_or_404(MemberPayment, pk=pk)
        return Response(
            AdminMemberPaymentSerializer(payment, context={"request": request}).data
        )


class AdminPaymentProofView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = serializers.Serializer

    @extend_schema(
        summary="Download a payment proof",
        tags=["Payments"],
        responses={200: OpenApiResponse(description="Private payment proof image file.")},
    )
    def get(self, request, pk):
        payment = get_object_or_404(MemberPayment, pk=pk)
        if not payment.proof_path or payment.proof_path == UTR_ONLY_PROOF_PATH:
            raise NotFound("No proof was submitted for this payment.")
        return file_response_for(
            payment.proof_path,
            PROOF_FOLDER,
            filename=f"payment-proof-{payment.pk}",
        )


class AdminPaymentApproveView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = MemberPaymentSerializer

    @extend_schema(
        summary="Approve a payment proof",
        tags=["Payments"],
        responses={200: PaymentDecisionSerializer},
    )
    def post(self, request, pk):
        payment = get_object_or_404(MemberPayment, pk=pk)
        try:
            payment, changed = approve_payment(payment, request.user)
        except PaymentStateError as exc:
            raise _state_error(exc) from exc
        return Response(
            {
                "status": payment.status,
                "payment_id": str(payment.pk),
                "already_verified": not changed,
            }
        )


class AdminPaymentRejectView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = MemberPaymentSerializer

    @extend_schema(
        summary="Reject a payment proof",
        tags=["Payments"],
        request=RejectPaymentSerializer,
        responses={200: PaymentDecisionSerializer},
    )
    def post(self, request, pk):
        payment = get_object_or_404(MemberPayment, pk=pk)
        serializer = RejectPaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            payment = reject_payment(payment, request.user, serializer.validated_data["reason"])
        except PaymentStateError as exc:
            raise _state_error(exc) from exc
        return Response({"status": payment.status, "payment_id": str(payment.pk)})


# Backward-compatible import name for callers that used the combined view.
AdminPaymentConfigView = AdminPaymentConfigDetailView

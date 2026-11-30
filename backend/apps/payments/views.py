"""Manual QR payment endpoints: server-managed config, private proof, admin review."""

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.common.exceptions import Conflict
from apps.common.permissions import IsAdmin, IsParticipant
from apps.common.services import record_audit
from apps.competition.models import Event

from .models import MemberPayment, PaymentConfig
from .serializers import (
    MemberPaymentSerializer,
    PaymentConfigSerializer,
    PaymentConfigUpdateSerializer,
    RejectPaymentSerializer,
    SubmitProofSerializer,
)
from .services import (
    PaymentStateError,
    approve_payment,
    current_event,
    get_payment_config,
    get_user_payment_state,
    reject_payment,
    submit_proof,
    ticket_for_user,
)
from .storage import PROOF_FOLDER, QR_FOLDER, file_response_for


def _state_error(exc):
    return Conflict(str(exc))


class PaymentConfigView(APIView):
    permission_classes = [IsAuthenticated]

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
        return Response(
            PaymentConfigSerializer(config, context={"request": request}).data
        )


class AdminPaymentConfigView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="List or retrieve payment configs", tags=["Payments"])
    def get(self, request, pk=None):
        if pk is not None:
            config = get_object_or_404(PaymentConfig, pk=pk)
            return Response(
                PaymentConfigSerializer(config, context={"request": request}).data
            )
        event_id = request.query_params.get("event_id")
        event = current_event() if not event_id else get_object_or_404(Event, pk=event_id)
        configs = PaymentConfig.objects.filter(event=event)
        return Response(
            PaymentConfigSerializer(configs, many=True, context={"request": request}).data
        )

    @extend_schema(
        summary="Update a payment config",
        tags=["Payments"],
        request=PaymentConfigUpdateSerializer,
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


class PaymentQRImageView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(summary="Download the configured QR image", tags=["Payments"])
    def get(self, request, pk):
        config = get_object_or_404(PaymentConfig, pk=pk)
        return file_response_for(config.qr_image_path, QR_FOLDER, filename="payment-qr")


class SubmitProofView(APIView):
    permission_classes = [IsAuthenticated, IsParticipant]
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
                serializer.validated_data["proof_image"],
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

    @extend_schema(summary="Get my payment status", tags=["Payments"])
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

    @extend_schema(summary="Get my confirmed ticket", tags=["Payments"])
    def get(self, request):
        try:
            return Response(ticket_for_user(request.user))
        except PaymentStateError as exc:
            raise _state_error(exc) from exc


class AdminPaymentListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="List payment submissions", tags=["Payments"])
    def get(self, request):
        payments = MemberPayment.objects.select_related("team", "user", "reviewed_by_admin")
        status_filter = request.query_params.get("status")
        if status_filter:
            payments = payments.filter(status=status_filter)
        event_id = request.query_params.get("event_id")
        if event_id:
            payments = payments.filter(event_id=event_id)
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(payments, request, view=self)
        return paginator.get_paginated_response(
            MemberPaymentSerializer(page, many=True, context={"request": request}).data
        )


class AdminPaymentDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="Get payment submission detail", tags=["Payments"])
    def get(self, request, pk):
        payment = get_object_or_404(MemberPayment, pk=pk)
        return Response(
            MemberPaymentSerializer(payment, context={"request": request}).data
        )


class AdminPaymentProofView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="Download a payment proof", tags=["Payments"])
    def get(self, request, pk):
        payment = get_object_or_404(MemberPayment, pk=pk)
        if not payment.proof_path:
            raise NotFound("No proof was submitted for this payment.")
        return file_response_for(
            payment.proof_path,
            PROOF_FOLDER,
            filename=f"payment-proof-{payment.pk}",
        )


class AdminPaymentApproveView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="Approve a payment proof", tags=["Payments"])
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

    @extend_schema(
        summary="Reject a payment proof",
        tags=["Payments"],
        request=RejectPaymentSerializer,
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

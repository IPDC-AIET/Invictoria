"""Payment routes mounted below /api/v1/ by the central router."""

from django.urls import path

from .views import (
    AdminPaymentApproveView,
    AdminPaymentDetailView,
    AdminPaymentListView,
    AdminPaymentRejectView,
    MyPaymentStatusView,
    MyTicketView,
    PaymentConfigView,
    SubmitProofView,
)

urlpatterns = [
    path("payments/qr", PaymentConfigView.as_view(), name="payment-qr"),
    path("payments/submit-proof", SubmitProofView.as_view(), name="payment-submit-proof"),
    path("payments/me", MyPaymentStatusView.as_view(), name="payment-me"),
    path("payments/me/ticket", MyTicketView.as_view(), name="payment-me-ticket"),
    path("admin/payments", AdminPaymentListView.as_view(), name="admin-payment-list"),
    path("admin/payments/<uuid:pk>", AdminPaymentDetailView.as_view(), name="admin-payment-detail"),
    path(
        "admin/payments/<uuid:pk>/approve",
        AdminPaymentApproveView.as_view(),
        name="admin-payment-approve",
    ),
    path(
        "admin/payments/<uuid:pk>/reject",
        AdminPaymentRejectView.as_view(),
        name="admin-payment-reject",
    ),
]

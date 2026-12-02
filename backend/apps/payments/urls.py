"""Payment routes mounted below /api/v1/ by the central router."""

from django.urls import path

from .views import (
    AdminPaymentApproveView,
    AdminPaymentConfigDetailView,
    AdminPaymentConfigListView,
    AdminPaymentConfigQrUploadView,
    AdminPaymentDetailView,
    AdminPaymentListView,
    AdminPaymentProofView,
    AdminPaymentRejectView,
    MyPaymentProofView,
    MyPaymentStatusView,
    MyTicketView,
    PaymentConfigView,
    PaymentQRImageView,
    SubmitProofView,
)

urlpatterns = [
    path("payments/qr", PaymentConfigView.as_view(), name="payment-qr"),
    path("payments/qr-image/<uuid:pk>", PaymentQRImageView.as_view(), name="payment-qr-image"),
    path("payments/submit-proof", SubmitProofView.as_view(), name="payment-submit-proof"),
    path("payments/me", MyPaymentStatusView.as_view(), name="payment-me"),
    path("payments/me/proof/<uuid:pk>", MyPaymentProofView.as_view(), name="payment-me-proof"),
    path("payments/me/ticket", MyTicketView.as_view(), name="payment-me-ticket"),
    path("admin/payment-config", AdminPaymentConfigListView.as_view(), name="admin-payment-config"),
    path(
        "admin/payment-config/<uuid:pk>",
        AdminPaymentConfigDetailView.as_view(),
        name="admin-payment-config-detail",
    ),
    path(
        "admin/payment-config/<uuid:pk>/qr-image",
        AdminPaymentConfigQrUploadView.as_view(),
        name="admin-payment-config-qr-upload",
    ),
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
    path(
        "admin/payments/<uuid:pk>/proof",
        AdminPaymentProofView.as_view(),
        name="admin-payment-proof",
    ),
]

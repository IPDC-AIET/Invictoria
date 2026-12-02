from django.urls import path

from .admin_collections import (
    AdminCertificateIssueView,
    AdminCertificateListView,
    AdminCertificateVerifyView,
    AdminNotificationListView,
    CertificateVerifyView,
    MyCertificatesView,
    NotificationListView,
    NotificationMarkAllReadView,
    NotificationReadView,
)
from .admin_dashboard import AdminActivityView, AdminDashboardSummaryView

urlpatterns = [
    path("admin/dashboard/summary", AdminDashboardSummaryView.as_view(), name="admin-dashboard-summary"),
    path("admin/dashboard/activity", AdminActivityView.as_view(), name="admin-dashboard-activity"),
    path("admin/certificates", AdminCertificateListView.as_view(), name="admin-certificate-list"),
    path("admin/certificates/issue", AdminCertificateIssueView.as_view(), name="admin-certificate-issue"),
    path("admin/certificates/verify", AdminCertificateVerifyView.as_view(), name="admin-certificate-verify"),
    path("certificates/verify", CertificateVerifyView.as_view(), name="certificate-verify"),
    path("certificates/me", MyCertificatesView.as_view(), name="certificate-me"),
    path("notifications", NotificationListView.as_view(), name="notification-list"),
    path("notifications/read-all", NotificationMarkAllReadView.as_view(), name="notification-read-all"),
    path("notifications/<uuid:pk>/read", NotificationReadView.as_view(), name="notification-read"),
    path("admin/notifications", AdminNotificationListView.as_view(), name="admin-notification-list"),
]

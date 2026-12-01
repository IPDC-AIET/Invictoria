from django.urls import path

from .admin_dashboard import AdminActivityView, AdminDashboardSummaryView

urlpatterns = [
    path("admin/dashboard/summary", AdminDashboardSummaryView.as_view(), name="admin-dashboard-summary"),
    path("admin/dashboard/activity", AdminActivityView.as_view(), name="admin-dashboard-activity"),
]

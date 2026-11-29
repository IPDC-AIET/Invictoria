"""Announcement routes, relative to the ``api/v1/`` include owned by D1."""
from django.urls import path

from .views import (
    AnnouncementCreateView,
    AnnouncementListView,
    AnnouncementUpdateView,
)

urlpatterns = [
    path("announcements", AnnouncementListView.as_view(), name="announcement-list"),
    path(
        "admin/announcements",
        AnnouncementCreateView.as_view(),
        name="admin-announcement-create",
    ),
    path(
        "admin/announcements/<uuid:pk>",
        AnnouncementUpdateView.as_view(),
        name="admin-announcement-detail",
    ),
]

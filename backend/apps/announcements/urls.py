"""Announcement routes, relative to the ``api/v1/`` include owned by D1."""
from django.urls import path

from .views import (
    AnnouncementAdminListCreateView,
    AnnouncementListView,
    AnnouncementUpdateView,
    VolunteerAnnouncementCreateView,
)

urlpatterns = [
    path("announcements", AnnouncementListView.as_view(), name="announcement-list"),
    path(
        "admin/announcements",
        AnnouncementAdminListCreateView.as_view(),
        name="admin-announcement-list-create",
    ),
    path(
        "volunteer/announcements",
        VolunteerAnnouncementCreateView.as_view(),
        name="volunteer-announcement-create",
    ),
    path(
        "admin/announcements/<uuid:pk>",
        AnnouncementUpdateView.as_view(),
        name="admin-announcement-detail",
    ),
]

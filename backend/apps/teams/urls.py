"""Team routes mounted below /api/v1/ by the central router."""

from django.urls import path

from .admin_views import (
    AdminParticipantDetailView,
    AdminParticipantListCreateView,
    AdminTeamDetailView,
    AdminTeamParticipantDeleteView,
)
from .views import (
    AdminJoinRequestListView,
    AdminJoinRequestReviewView,
    AdminTeamAssignmentView,
    AdminTeamListView,
    AdminTeamStatusView,
    AdminVolunteerBulkAssignView,
    JoinRequestByNameCreateView,
    JoinRequestCreateView,
    JoinRequestListView,
    JoinRequestReviewView,
    MyJoinRequestListView,
    MyTeamDetailView,
    TeamRegistrationView,
)
from .volunteer_views import (
    VolunteerDashboardView,
    VolunteerJoinRequestReviewView,
    VolunteerParticipantCreateView,
    VolunteerParticipantDeleteView,
    VolunteerParticipantListView,
    VolunteerParticipantUpdateView,
    VolunteerTeamDetailView,
    VolunteerTeamListView,
)

urlpatterns = [
    path("teams", TeamRegistrationView.as_view(), name="team-registration"),
    path("teams/me", MyTeamDetailView.as_view(), name="my-team"),
    path("teams/join-requests", JoinRequestByNameCreateView.as_view(), name="join-request-by-name"),
    path("teams/join-requests/mine", MyJoinRequestListView.as_view(), name="my-join-requests"),
    path("admin/teams", AdminTeamListView.as_view(), name="admin-team-list"),
    path("admin/teams/<uuid:pk>", AdminTeamDetailView.as_view(), name="admin-team-detail"),
    path("admin/teams/<uuid:pk>/status", AdminTeamStatusView.as_view(), name="admin-team-status"),
    path(
        "admin/teams/<uuid:pk>/assign-volunteer",
        AdminTeamAssignmentView.as_view(),
        name="admin-team-assign-volunteer",
    ),
    path(
        "admin/volunteers/<uuid:pk>/teams",
        AdminVolunteerBulkAssignView.as_view(),
        name="admin-volunteer-bulk-assign",
    ),
    path(
        "admin/participants",
        AdminParticipantListCreateView.as_view(),
        name="admin-participant-list-create",
    ),
    path(
        "admin/participants/<uuid:user_id>",
        AdminParticipantDetailView.as_view(),
        name="admin-participant-detail",
    ),
    path(
        "admin/teams/<uuid:team_id>/participants/<uuid:user_id>",
        AdminTeamParticipantDeleteView.as_view(),
        name="admin-team-participant-delete",
    ),
    path("teams/<uuid:team_id>/join-requests", JoinRequestCreateView.as_view(), name="join-request-create"),
    path("teams/<uuid:team_id>/join-requests/list", JoinRequestListView.as_view(), name="join-request-list"),
    path(
        "teams/join-requests/<uuid:pk>/review",
        JoinRequestReviewView.as_view(),
        name="join-request-review",
    ),
    path(
        "admin/team-join-requests",
        AdminJoinRequestListView.as_view(),
        name="admin-join-request-list",
    ),
    path(
        "admin/team-join-requests/<uuid:pk>/review",
        AdminJoinRequestReviewView.as_view(),
        name="admin-join-request-review",
    ),
    path(
        "volunteer/team-join-requests/<uuid:pk>/review",
        VolunteerJoinRequestReviewView.as_view(),
        name="volunteer-join-request-review",
    ),
    path("volunteer/dashboard", VolunteerDashboardView.as_view(), name="volunteer-dashboard"),
    path("volunteer/teams", VolunteerTeamListView.as_view(), name="volunteer-team-list"),
    path("volunteer/teams/<uuid:pk>", VolunteerTeamDetailView.as_view(), name="volunteer-team-detail"),
    path(
        "volunteer/teams/<uuid:team_id>/participants",
        VolunteerParticipantCreateView.as_view(),
        name="volunteer-participant-create",
    ),
    path(
        "volunteer/teams/<uuid:team_id>/participants/<uuid:user_id>",
        VolunteerParticipantDeleteView.as_view(),
        name="volunteer-participant-delete",
    ),
    path(
        "volunteer/participants",
        VolunteerParticipantListView.as_view(),
        name="volunteer-participant-list",
    ),
    path(
        "volunteer/participants/<uuid:user_id>",
        VolunteerParticipantUpdateView.as_view(),
        name="volunteer-participant-update",
    ),
]

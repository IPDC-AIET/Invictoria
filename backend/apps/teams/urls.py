"""Team routes mounted below /api/v1/ by the central router."""

from django.urls import path

from .views import (
    AdminJoinRequestReviewView,
    AdminTeamAssignmentView,
    AdminTeamListView,
    AdminTeamStatusView,
    JoinRequestByNameCreateView,
    JoinRequestCreateView,
    JoinRequestListView,
    MyJoinRequestListView,
    MyTeamDetailView,
    TeamRegistrationView,
)

urlpatterns = [
    path("teams", TeamRegistrationView.as_view(), name="team-registration"),
    path("teams/me", MyTeamDetailView.as_view(), name="my-team"),
    path("teams/join-requests", JoinRequestByNameCreateView.as_view(), name="join-request-by-name"),
    path("teams/join-requests/mine", MyJoinRequestListView.as_view(), name="my-join-requests"),
    path("admin/teams", AdminTeamListView.as_view(), name="admin-team-list"),
    path("admin/teams/<uuid:pk>/status", AdminTeamStatusView.as_view(), name="admin-team-status"),
    path(
        "admin/teams/<uuid:pk>/assign-volunteer",
        AdminTeamAssignmentView.as_view(),
        name="admin-team-assign-volunteer",
    ),
    path("teams/<uuid:team_id>/join-requests", JoinRequestCreateView.as_view(), name="join-request-create"),
    path("teams/<uuid:team_id>/join-requests/list", JoinRequestListView.as_view(), name="join-request-list"),
    path(
        "admin/team-join-requests/<uuid:pk>/review",
        AdminJoinRequestReviewView.as_view(),
        name="admin-join-request-review",
    ),
]

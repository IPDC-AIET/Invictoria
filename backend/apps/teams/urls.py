"""Team routes mounted below /api/v1/ by the existing central router."""

from django.urls import path

from .views import MyTeamDetailView, TeamRegistrationView

urlpatterns = [
    path("teams", TeamRegistrationView.as_view(), name="team-registration"),
    path("teams/me", MyTeamDetailView.as_view(), name="my-team"),
]

"""Score and leaderboard routes mounted below /api/v1/ by the central router."""

from django.urls import path

from .views import (
    AdminScoreCreateView,
    AdminScoreUpdateView,
    ExactScoreView,
    LeaderboardView,
    VolunteerScoreListCreateView,
    VolunteerScoreUpdateView,
)

urlpatterns = [
    path("admin/scores", AdminScoreCreateView.as_view(), name="admin-score-create"),
    path("admin/scores/<uuid:pk>", AdminScoreUpdateView.as_view(), name="admin-score-update"),
    path("volunteer/scores", VolunteerScoreListCreateView.as_view(), name="volunteer-score-list-create"),
    path("volunteer/scores/<uuid:pk>", VolunteerScoreUpdateView.as_view(), name="volunteer-score-update"),
    path("leaderboard", LeaderboardView.as_view(), name="leaderboard"),
    path("scores/own", ExactScoreView.as_view(), name="exact-scores-own"),
]

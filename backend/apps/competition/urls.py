from django.urls import path
from .views import (
    CurrentCompetitionView,
    EventListView,
    RoundListView,
    AdminRoundCreateView,
    AdminRoundUpdateView,
)

urlpatterns = [
    path("events", EventListView.as_view()),
    path("events/current", CurrentCompetitionView.as_view()),
    path("events/rounds", RoundListView.as_view()),
    path("admin/rounds", AdminRoundCreateView.as_view()),
    path("admin/rounds/<uuid:pk>", AdminRoundUpdateView.as_view()),
]
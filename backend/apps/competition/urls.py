from django.urls import path
from .views import (
    AdminEventDetailView,
    AdminEventListCreateView,
    AdminRoundCreateView,
    AdminRoundCriterionCreateView,
    AdminRoundCriterionUpdateView,
    AdminRoundListView,
    AdminRoundUpdateView,
    CurrentCompetitionView,
    EventListView,
    RoundListView,
)

urlpatterns = [
    path("events", EventListView.as_view()),
    path("events/current", CurrentCompetitionView.as_view()),
    path("events/rounds", RoundListView.as_view()),
    path("admin/events", AdminEventListCreateView.as_view(), name="admin-event-list-create"),
    path("admin/events/<uuid:pk>", AdminEventDetailView.as_view(), name="admin-event-detail"),
    path("admin/rounds", AdminRoundCreateView.as_view(), name="admin-round-list-create"),
    path("admin/rounds/<uuid:round_id>/criteria", AdminRoundCriterionCreateView.as_view(), name="admin-criterion-create"),
    path("admin/criteria/<uuid:pk>", AdminRoundCriterionUpdateView.as_view(), name="admin-criterion-update"),
    path("admin/rounds/<uuid:pk>", AdminRoundUpdateView.as_view()),
]
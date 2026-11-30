"""Test-only URLConf for the announcement tests.

The global URLConf is populated; this module keeps announcement tests focused
on their own routes.
"""
from django.urls import include, path


urlpatterns = [
    path("api/v1/", include("apps.announcements.urls")),
]

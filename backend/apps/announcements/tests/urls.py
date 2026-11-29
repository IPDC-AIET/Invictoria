"""Test-only URLConf for the announcement tests.

Other teams' ``urls.py`` files are still empty stubs, so the global URLConf
cannot be populated. This module exposes only the announcements routes.
"""
from django.urls import include, path


urlpatterns = [
    path("api/v1/", include("apps.announcements.urls")),
]

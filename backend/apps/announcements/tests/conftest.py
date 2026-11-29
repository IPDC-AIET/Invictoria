"""Test-only fixture for the database-owned ``announcements`` table.

The table belongs to the database team, so the model is ``managed=False`` and
has no Django migration. Tests create the table with the schema editor instead.

D1's real ``users.User`` model is used directly: it has an integer primary key,
so ``created_by`` is an integer here. No throwaway user stand-in is needed.
"""
import pytest
from django.db import connection

from apps.announcements.models import Announcement


@pytest.fixture(autouse=True)
def announcement_urls(settings):
    """Use only the announcements URLs; other teams' URL files are empty stubs."""
    settings.ROOT_URLCONF = "apps.announcements.tests.urls"


@pytest.fixture(autouse=True)
def announcement_table(transactional_db):
    """Create and drop ``announcements`` around each test."""
    meta = Announcement._meta
    was_managed = meta.managed
    meta.managed = True
    try:
        with connection.schema_editor() as schema_editor:
            schema_editor.create_model(Announcement)
        yield
    finally:
        meta.managed = was_managed
        with connection.schema_editor() as schema_editor:
            schema_editor.delete_model(Announcement)

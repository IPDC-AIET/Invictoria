import pytest


@pytest.fixture(autouse=True)
def _test_root_urlconf(settings):
    settings.ROOT_URLCONF = "apps.competition.tests.urls"


@pytest.fixture(scope="session", autouse=True)
def _unmanaged_round_table(django_db_setup, django_db_blocker):
    """Create Round table for unmanaged model in test DB."""
    from django.db import connection

    from apps.competition.models import Round

    was_managed = Round._meta.managed
    Round._meta.managed = True
    try:
        with django_db_blocker.unblock():
            with connection.schema_editor() as schema_editor:
                schema_editor.create_model(Round)
        yield
    finally:
        with django_db_blocker.unblock():
            with connection.schema_editor() as schema_editor:
                schema_editor.delete_model(Round)
        Round._meta.managed = was_managed

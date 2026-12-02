"""Shared fixtures for canonical, database-owned tables.

The production tables are created by the database team's SQL migrations. Tests
use SQLite and recreate the same columns through Django's schema editor so the
unmanaged models can be exercised without a live PostgreSQL instance.
"""

import pytest
from django.db import connection

from apps.announcements.models import Announcement
from apps.common.models import AuditLog, Certificate, ChatbotFaq, Notification
from apps.competition.models import Event, Match, Round, RoundCriteria, Topic
from apps.payments.models import MemberPayment, PaymentConfig
from apps.scores.models import AuthorizedScore, LeaderboardEntry, Score
from apps.teams.models import Team, TeamJoinRequest
from apps.users.admin_models import Admin
from apps.users.models import User

# Dependency order matters: FKs must point to an existing table.
CANONICAL_MODELS = [
    Admin,
    User,
    Event,
    Topic,
    Team,
    Round,
    RoundCriteria,
    Match,
    TeamJoinRequest,
    PaymentConfig,
    MemberPayment,
    Notification,
    Certificate,
    AuditLog,
    ChatbotFaq,
    Score,
    Announcement,
]

VIEW_TABLE_SQL = [
    """
    CREATE TABLE leaderboard_public (
        team_id char(32) NOT NULL PRIMARY KEY,
        event_id char(32) NOT NULL,
        round_id char(32) NOT NULL,
        rank_position integer NOT NULL,
        team_name varchar(150) NOT NULL,
        status varchar(20) NOT NULL
    )
    """,
    """
    CREATE TABLE authorized_scores (
        team_id char(32) NOT NULL,
        event_id char(32) NOT NULL,
        round_id char(32) NOT NULL,
        criterion_id char(32) NOT NULL,
        team_name varchar(150) NOT NULL,
        criterion_label varchar(120),
        points decimal(10, 2) NOT NULL,
        feedback text,
        updated_at datetime,
        updated_by_user_id char(32),
        updated_by_admin_id char(32)
    )
    """,
]


@pytest.fixture(scope="session", autouse=True)
def canonical_schema(django_db_setup, django_db_blocker):
    """Create canonical tables once for the test database."""
    with django_db_blocker.unblock():
        with connection.schema_editor() as editor:
            for model in CANONICAL_MODELS:
                editor.create_model(model)
        with connection.cursor() as cursor:
            for statement in VIEW_TABLE_SQL:
                cursor.execute(statement)

    yield

    with django_db_blocker.unblock():
        with connection.cursor() as cursor:
            cursor.execute("DROP TABLE IF EXISTS authorized_scores")
            cursor.execute("DROP TABLE IF EXISTS leaderboard_public")
        with connection.schema_editor() as editor:
            for model in reversed(CANONICAL_MODELS):
                editor.delete_model(model)


@pytest.fixture(autouse=True)
def _clear_django_cache_between_tests():
    """Isolate throttling/cache state between tests.

    `DEFAULT_THROTTLE_CLASSES` use Django's cache; with LocMemCache shared across
    a pytest session, counts would otherwise accumulate across tests.
    """
    from django.core.cache import cache

    cache.clear()
    yield
    cache.clear()

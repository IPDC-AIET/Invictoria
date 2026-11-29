"""Auth flow tests — owner D1. Endpoints are the fixed /api/v1/auth/* paths."""
import pytest
from django.conf import settings
from django.core.cache import cache
from rest_framework.response import Response
from rest_framework.test import APIClient, APIRequestFactory, force_authenticate
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.common.permissions import IsAdmin, IsApprovedAndPaidTeam
from apps.users.models import User
from apps.users.views import LoginView, RegisterView, RefreshView

REGISTER_URL = "/api/v1/auth/register"
LOGIN_URL = "/api/v1/auth/login"
REFRESH_URL = "/api/v1/auth/token/refresh"
ME_URL = "/api/v1/auth/me"
LOGOUT_URL = "/api/v1/auth/logout"
PASSWORD = "Str0ng-Passphrase!42"

pytestmark = pytest.mark.django_db


@pytest.fixture
def client():
    """Use DRF's client so Bearer credentials can be set on requests."""
    return APIClient()


@pytest.fixture(autouse=True)
def clear_throttle_cache():
    """Keep per-test throttle counters from leaking between tests."""
    cache.clear()


def create_user(email="user@example.com", password=PASSWORD, **extra_fields):
    return User.objects.create_user(email=email, password=password, **extra_fields)


def register(client, email, password=PASSWORD, **extra_fields):
    payload = {"email": email, "password": password, **extra_fields}
    return client.post(REGISTER_URL, payload, format="json")


def login(client, email, password=PASSWORD):
    return client.post(LOGIN_URL, {"email": email, "password": password}, format="json")


def authenticated_client(client, user):
    response = login(client, user.email)
    assert response.status_code == 200, response.data
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
    return response.data


class AdminOnlyTestView(APIView):
    """Test-only endpoint; does not change the application's URL registry."""

    permission_classes = [IsAdmin]

    def get(self, request):
        return Response({"ok": True})


def test_register_success(client):
    response = register(client, "Alice@Example.com")

    assert response.status_code == 201, response.data
    user = User.objects.get(email="alice@example.com")
    assert user.check_password(PASSWORD)
    assert user.role == User.Role.TEAM_USER
    assert response.data["email"] == "alice@example.com"
    assert "password" not in response.data


def test_register_duplicate_email_case_insensitive(client):
    create_user("dupe@example.com")

    response = register(client, "DUPE@Example.com")

    assert response.status_code == 400
    assert "email" in str(response.data).lower()


def test_register_weak_password(client):
    response = register(client, "weak@example.com", password="123")

    assert response.status_code == 400
    assert "password" in str(response.data).lower()


def test_register_ignores_client_sent_privileged_fields(client):
    response = register(
        client,
        "privileged@example.com",
        role="ADMIN",
        is_staff=True,
        is_superuser=True,
    )

    assert response.status_code == 201, response.data
    user = User.objects.get(email="privileged@example.com")
    assert user.role == User.Role.TEAM_USER
    assert user.is_staff is False
    assert user.is_superuser is False


def test_model_save_lowercases_email():
    user = create_user("Mixed@Example.com")
    user.first_name = "Updated"
    user.save()

    user.refresh_from_db()
    assert user.email == "mixed@example.com"


def test_login_success(client):
    create_user("login@example.com")

    response = login(client, "login@example.com")

    assert response.status_code == 200, response.data
    assert {"access", "refresh", "user"} <= set(response.data)
    assert response.data["user"]["email"] == "login@example.com"


def test_login_is_case_insensitive(client):
    create_user("case@example.com")

    response = login(client, "CASE@Example.COM")

    assert response.status_code == 200, response.data
    assert response.data["user"]["email"] == "case@example.com"


def test_login_wrong_password(client):
    create_user("wrong@example.com")

    response = login(client, "wrong@example.com", password="not-the-right-password")

    assert response.status_code == 401


def test_me_with_token(client):
    user = create_user("me@example.com")
    authenticated_client(client, user)

    response = client.get(ME_URL)

    assert response.status_code == 200
    assert response.data["email"] == "me@example.com"


def test_me_without_token(client):
    response = client.get(ME_URL)

    assert response.status_code == 401


def test_refresh_token(client):
    user = create_user("refresh@example.com")
    tokens = authenticated_client(client, user)

    response = client.post(REFRESH_URL, {"refresh": tokens["refresh"]}, format="json")

    assert response.status_code == 200, response.data
    assert "access" in response.data


def test_logout_blacklists_refresh_and_reuse_fails(client):
    user = create_user("logout@example.com")
    tokens = authenticated_client(client, user)

    logout_response = client.post(LOGOUT_URL, {"refresh": tokens["refresh"]}, format="json")
    assert logout_response.status_code == 204

    reuse_response = client.post(REFRESH_URL, {"refresh": tokens["refresh"]}, format="json")
    assert reuse_response.status_code == 401


def test_logout_missing_or_invalid_refresh_returns_400(client):
    user = create_user("logout-errors@example.com")
    authenticated_client(client, user)

    missing = client.post(LOGOUT_URL, {}, format="json")
    assert missing.status_code == 400
    assert "refresh" in str(missing.data).lower()

    invalid = client.post(LOGOUT_URL, {"refresh": "not-a-token"}, format="json")
    assert invalid.status_code == 400
    assert "invalid" in str(invalid.data).lower()


def test_is_admin_allows_admin_and_denies_team_user():
    factory = APIRequestFactory()
    admin_request = factory.get("/admin-only")
    force_authenticate(
        admin_request, user=User(email="admin@example.com", role=User.Role.ADMIN)
    )
    admin_response = AdminOnlyTestView.as_view()(admin_request)
    assert admin_response.status_code == 200

    team_request = factory.get("/admin-only")
    force_authenticate(
        team_request, user=User(email="team@example.com", role=User.Role.TEAM_USER)
    )
    team_response = AdminOnlyTestView.as_view()(team_request)
    assert team_response.status_code == 403


def test_is_approved_and_paid_team_denies_by_default():
    request = APIRequestFactory().get("/")
    force_authenticate(request, user=User(email="team@example.com"))

    assert IsApprovedAndPaidTeam().has_permission(request, None) is False


def test_throttle_settings_and_auth_scope():
    rates = settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]
    assert rates["anon"] == "20/min"
    assert rates["user"] == "100/min"
    assert rates["auth"] == "10/min"
    assert "rest_framework.throttling.AnonRateThrottle" in settings.REST_FRAMEWORK[
        "DEFAULT_THROTTLE_CLASSES"
    ]
    assert "rest_framework.throttling.UserRateThrottle" in settings.REST_FRAMEWORK[
        "DEFAULT_THROTTLE_CLASSES"
    ]
    assert RegisterView.throttle_scope == "auth"
    assert LoginView.throttle_scope == "auth"
    for view in (RegisterView, LoginView):
        assert ScopedRateThrottle in view.throttle_classes
        assert len(view.throttle_classes) == 3  # anon + user + scoped
    assert getattr(RefreshView, "throttle_scope", None) is None

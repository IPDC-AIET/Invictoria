from types import SimpleNamespace

import pytest
from django.db import connection
from django.urls import Resolver404, resolve
from rest_framework.test import APIRequestFactory, force_authenticate

from api.v1 import urls as v1_urls
from apps.teams.views import MyTeamDetailView, TeamRegistrationView

TEAM_PAYLOAD = {
    "name": "Logic Warriors",
    "institution": "AIET",
    "team_size": 2,
    "members": [
        {
            "name": "Leader",
            "email": "leader@example.com",
            "phone": "9876543210",
            "is_leader": True,
        },
        {
            "name": "Member",
            "email": "member@example.com",
            "phone": "9876543211",
            "is_leader": False,
        },
    ],
}


def authenticated_request(view, method, path, data=None, role="TEAM_USER"):
    factory = APIRequestFactory()
    request = getattr(factory, method)(path, data, format="json") if data is not None else getattr(
        factory, method
    )(path)
    force_authenticate(
        request,
        user=SimpleNamespace(is_authenticated=True, role=role, pk=17),
    )
    return view.as_view()(request)


def error_body(response):
    body = response.data
    assert body["success"] is False
    assert set(body) == {"success", "error"}
    assert set(body["error"]) == {"code", "message", "details"}
    return body["error"]


def test_only_contract_supported_team_routes_are_registered():
    registration = resolve("/teams", urlconf="apps.teams.urls")
    my_team = resolve("/teams/me", urlconf="apps.teams.urls")

    assert registration.url_name == "team-registration"
    assert my_team.url_name == "my-team"
    assert any(
        getattr(
            getattr(urlpattern, "urlconf_name", None),
            "__name__",
            getattr(urlpattern, "urlconf_name", None),
        )
        == "apps.teams.urls"
        for urlpattern in v1_urls.urlpatterns
    )

    for unsupported in (
        "/teams/register/",
        "/teams/me/members/",
        "/teams/me/members/17/",
    ):
        with pytest.raises(Resolver404):
            resolve(unsupported, urlconf="apps.teams.urls")


def test_valid_registration_fails_closed_with_shared_error_envelope():
    response = authenticated_request(
        TeamRegistrationView,
        "post",
        "/api/v1/teams",
        TEAM_PAYLOAD,
    )

    assert response.status_code == 503
    error = error_body(response)
    assert error["code"] == "SERVER_ERROR"
    assert "ownership relationship" in error["message"]


def test_registration_rejects_password_and_invalid_payloads():
    payload = dict(TEAM_PAYLOAD, password="should-not-be-accepted")
    response = authenticated_request(
        TeamRegistrationView,
        "post",
        "/api/v1/teams",
        payload,
    )

    assert response.status_code == 400
    error = error_body(response)
    assert error["code"] == "VALIDATION_ERROR"
    assert error["details"]


def test_my_team_get_and_mutations_fail_closed():
    responses = (
        authenticated_request(
            MyTeamDetailView,
            "get",
            "/api/v1/teams/me",
        ),
        authenticated_request(
            MyTeamDetailView,
            "patch",
            "/api/v1/teams/me",
            {"name": "Updated"},
        ),
        authenticated_request(
            MyTeamDetailView,
            "put",
            "/api/v1/teams/me",
            {"name": "Updated"},
        ),
    )

    for response in responses:
        assert response.status_code == 503
        error = error_body(response)
        assert error["code"] == "SERVER_ERROR"
        assert "ownership relationship" in error["message"]


def test_team_endpoints_require_team_user_role():
    response = authenticated_request(
        MyTeamDetailView,
        "get",
        "/api/v1/teams/me",
        role="ADMIN",
    )

    assert response.status_code == 403
    assert error_body(response)["code"] == "FORBIDDEN"


def test_fail_closed_team_operations_execute_no_sql():
    executed_sql = []

    def capture_sql(execute, sql, params, many, context):
        executed_sql.append(sql)
        return execute(sql, params, many, context)

    with connection.execute_wrapper(capture_sql):
        registration = authenticated_request(
            TeamRegistrationView,
            "post",
            "/api/v1/teams",
            TEAM_PAYLOAD,
        )
        retrieval = authenticated_request(
            MyTeamDetailView,
            "get",
            "/api/v1/teams/me",
        )
        update = authenticated_request(
            MyTeamDetailView,
            "patch",
            "/api/v1/teams/me",
            {"name": "Updated"},
        )

    assert [registration.status_code, retrieval.status_code, update.status_code] == [
        503,
        503,
        503,
    ]
    assert executed_sql == []

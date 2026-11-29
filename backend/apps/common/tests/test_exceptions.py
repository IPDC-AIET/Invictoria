"""Direct tests for the shared DRF error-code mapping (no URLs needed)."""
import pytest
from rest_framework import status
from rest_framework.exceptions import (
    APIException,
    MethodNotAllowed,
    NotAuthenticated,
    NotFound,
    PermissionDenied,
    ValidationError,
)

from apps.common.exceptions import api_exception_handler

CONTEXT = {"view": None, "request": None}


class Conflict(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "Request conflicts with the current state."
    default_code = "conflict"


def assert_error(response, status_code, code):
    """Check the shared error envelope and its required fields."""
    assert response.status_code == status_code
    body = response.data
    assert body["success"] is False
    assert set(body["error"]) == {"code", "message", "details"}
    assert body["error"]["code"] == code
    assert isinstance(body["error"]["message"], str)
    assert isinstance(body["error"]["details"], dict)


def test_method_not_allowed_maps_to_405():
    response = api_exception_handler(MethodNotAllowed("PUT"), CONTEXT)

    assert_error(response, status.HTTP_405_METHOD_NOT_ALLOWED, "METHOD_NOT_ALLOWED")


def test_custom_409_maps_to_conflict():
    response = api_exception_handler(Conflict(), CONTEXT)

    assert_error(response, status.HTTP_409_CONFLICT, "CONFLICT")


@pytest.mark.parametrize(
    "exception, status_code, code",
    [
        (
            ValidationError({"title": ["This field is required."]}),
            status.HTTP_400_BAD_REQUEST,
            "VALIDATION_ERROR",
        ),
        (NotAuthenticated(), status.HTTP_401_UNAUTHORIZED, "UNAUTHORIZED"),
        (PermissionDenied(), status.HTTP_403_FORBIDDEN, "FORBIDDEN"),
        (NotFound(), status.HTTP_404_NOT_FOUND, "NOT_FOUND"),
    ],
)
def test_existing_codes_are_unchanged(exception, status_code, code):
    response = api_exception_handler(exception, CONTEXT)

    assert_error(response, status_code, code)

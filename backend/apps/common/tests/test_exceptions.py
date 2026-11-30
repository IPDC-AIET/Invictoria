"""Direct tests for the shared DRF error-code mapping."""

from rest_framework import status
from rest_framework.exceptions import (
    APIException,
    MethodNotAllowed,
    NotAuthenticated,
    NotFound,
    PermissionDenied,
    ValidationError,
)

from apps.common.exceptions import Conflict, api_exception_handler
from apps.common.responses import SuccessEnvelopeRenderer

CONTEXT = {"view": None, "request": None}


def assert_error(response, status_code, code):
    assert response.status_code == status_code
    body = response.data
    assert body["success"] is False
    assert set(body["error"]) == {"code", "message", "details"}
    assert body["error"]["code"] == code
    assert isinstance(body["error"]["message"], str)
    assert isinstance(body["error"]["details"], dict)


def test_conflict_is_a_409_api_exception():
    exc = Conflict("Already submitted.")
    assert exc.status_code == status.HTTP_409_CONFLICT


def test_common_exceptions_are_mapped_to_contract_codes():
    cases = [
        (ValidationError({"field": ["Required."]}), 400, "VALIDATION_ERROR"),
        (NotAuthenticated(), 401, "UNAUTHORIZED"),
        (PermissionDenied("No."), 403, "FORBIDDEN"),
        (NotFound(), 404, "NOT_FOUND"),
        (MethodNotAllowed("GET"), 405, "METHOD_NOT_ALLOWED"),
        (Conflict(), 409, "CONFLICT"),
        (APIException("Boom"), 500, "SERVER_ERROR"),
    ]
    for exc, expected_status, expected_code in cases:
        assert_error(
            api_exception_handler(exc, CONTEXT), expected_status, expected_code
        )


def test_success_envelope_renderer_wraps_200_but_not_errors_or_204():
    renderer = SuccessEnvelopeRenderer()

    class FakeResponse:
        def __init__(self, status_code):
            self.status_code = status_code

    success = renderer.render({"ok": True}, renderer_context={"response": FakeResponse(200)})
    assert b'"success":true' in success
    assert b'"data":{"ok":true}' in success

    error = renderer.render(
        {"success": False, "error": {}}, renderer_context={"response": FakeResponse(400)}
    )
    assert b'"success":false' in error

    empty = renderer.render(
        {"ignored": True}, renderer_context={"response": FakeResponse(204)}
    )
    assert empty == b""

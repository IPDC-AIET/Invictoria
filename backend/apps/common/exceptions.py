"""Shared DRF exception handler — owners D1 + D6."""
import logging

from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger("django.request")


class Conflict(APIException):
    """409 response for canonical invalid-state conflicts."""

    status_code = status.HTTP_409_CONFLICT
    default_detail = "Request conflicts with the current state."
    default_code = "conflict"

STATUS_ERROR_CODES = {
    status.HTTP_400_BAD_REQUEST: "VALIDATION_ERROR",
    status.HTTP_401_UNAUTHORIZED: "UNAUTHORIZED",
    status.HTTP_403_FORBIDDEN: "FORBIDDEN",
    status.HTTP_404_NOT_FOUND: "NOT_FOUND",
    status.HTTP_405_METHOD_NOT_ALLOWED: "METHOD_NOT_ALLOWED",
    status.HTTP_409_CONFLICT: "CONFLICT",
    status.HTTP_429_TOO_MANY_REQUESTS: "THROTTLED",
    status.HTTP_500_INTERNAL_SERVER_ERROR: "SERVER_ERROR",
}

GENERIC_MESSAGES = {
    status.HTTP_400_BAD_REQUEST: "Request validation failed.",
    status.HTTP_401_UNAUTHORIZED: "Authentication credentials are missing or invalid.",
    status.HTTP_403_FORBIDDEN: "You do not have permission to perform this action.",
    status.HTTP_404_NOT_FOUND: "Resource not found.",
    status.HTTP_405_METHOD_NOT_ALLOWED: "Method not allowed.",
    status.HTTP_409_CONFLICT: "Request conflicts with the current state.",
    status.HTTP_429_TOO_MANY_REQUESTS: "Too many requests.",
    status.HTTP_500_INTERNAL_SERVER_ERROR: "Internal server error.",
}


def _error_payload(code, message, details):
    return {
        "success": False,
        "error": {"code": code, "message": message, "details": details},
    }


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        view = context.get("view") if isinstance(context, dict) else None
        request = context.get("request") if isinstance(context, dict) else None
        logger.exception(
            "Unhandled API exception in %s on %s",
            view.__class__.__name__ if view is not None else "unknown view",
            getattr(request, "path", "<unknown>"),
            exc_info=exc,
        )
        return Response(
            _error_payload(
                "SERVER_ERROR",
                GENERIC_MESSAGES[status.HTTP_500_INTERNAL_SERVER_ERROR],
                {},
            ),
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    status_code = response.status_code
    code = STATUS_ERROR_CODES.get(
        status_code,
        "SERVER_ERROR" if status_code >= 500 else "API_ERROR",
    )

    if status_code == status.HTTP_400_BAD_REQUEST:
        details = response.data
        message = GENERIC_MESSAGES[status_code]
    else:
        details = {}
        data = response.data
        message = (
            str(data.get("detail"))
            if isinstance(data, dict) and data.get("detail") is not None
            else GENERIC_MESSAGES.get(status_code, "Request failed.")
        )

    response.data = _error_payload(code, message, details)
    return response

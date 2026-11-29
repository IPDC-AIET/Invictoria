"""Announcement API views.

D1's ``SuccessEnvelopeRenderer`` wraps every successful response, so these views
return plain ``serializer.data``. Errors are wrapped by D1's exception handler.
"""
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import (
    OpenApiExample,
    OpenApiResponse,
    extend_schema,
    inline_serializer,
)
from rest_framework import generics, serializers
from rest_framework.permissions import IsAuthenticated

from apps.common.permissions import IsAdmin

from .models import Announcement
from .serializers import AnnouncementSerializer


ANNOUNCEMENT_EXAMPLE = {
    "id": "3f7c8d3e-6b6a-4a12-9a8f-0d2c1e5f4a11",
    "title": "Round 1 starts at 9 AM",
    "body": "Please join the competition lobby by 8:45 AM.",
    "status": "PUBLISHED",
    "published_at": "2026-11-29T09:00:00Z",
    "created_by": 7,
    "created_at": "2026-11-29T08:30:00Z",
    "updated_at": "2026-11-29T08:30:00Z",
}

SUCCESS_EXAMPLE = {"success": True, "data": ANNOUNCEMENT_EXAMPLE, "message": ""}

LIST_EXAMPLE = {
    "success": True,
    "data": {
        "count": 21,
        "next": "http://testserver/api/v1/announcements?page=2",
        "previous": None,
        "results": [ANNOUNCEMENT_EXAMPLE],
    },
    "message": "",
}

# Schemas describe what the renderer actually sends on the wire.
AnnouncementEnvelope = inline_serializer(
    name="AnnouncementEnvelope",
    fields={
        "success": serializers.BooleanField(),
        "data": AnnouncementSerializer(),
        "message": serializers.CharField(allow_blank=True),
    },
)


def _error_example(status_code, code, message, details=None):
    """Build an error example in D1's shared exception-envelope shape."""
    return OpenApiExample(
        f"{status_code} error response",
        value={
            "success": False,
            "error": {
                "code": code,
                "message": message,
                "details": details or {},
            },
        },
        status_codes=[status_code],
        response_only=True,
    )


def _error_responses():
    """Error examples shared by every announcement endpoint."""
    return {
        400: OpenApiResponse(
            response=OpenApiTypes.OBJECT,
            description="Request validation failed.",
            examples=[
                _error_example(
                    400,
                    "VALIDATION_ERROR",
                    "Request validation failed.",
                    {"title": ["This field may not be blank."]},
                )
            ],
        ),
        401: OpenApiResponse(
            response=OpenApiTypes.OBJECT,
            description="Authentication credentials are missing or invalid.",
            examples=[
                _error_example(
                    401,
                    "UNAUTHORIZED",
                    "Authentication credentials are missing or invalid.",
                )
            ],
        ),
        403: OpenApiResponse(
            response=OpenApiTypes.OBJECT,
            description="Authenticated but forbidden.",
            examples=[
                _error_example(
                    403,
                    "FORBIDDEN",
                    "You do not have permission to perform this action.",
                )
            ],
        ),
        404: OpenApiResponse(
            response=OpenApiTypes.OBJECT,
            description="Resource not found.",
            examples=[
                _error_example(404, "NOT_FOUND", "Resource not found.")
            ],
        ),
        405: OpenApiResponse(
            response=OpenApiTypes.OBJECT,
            description="Method not allowed (PATCH and POST only where applicable).",
            examples=[
                _error_example(
                    405, "API_ERROR", 'Method "PUT" not allowed.'
                )
            ],
        ),
        409: OpenApiResponse(
            response=OpenApiTypes.OBJECT,
            description="Conflict / invalid state.",
            examples=[_error_example(409, "API_ERROR", "Conflict.")],
        ),
    }


class AnnouncementListView(generics.ListAPIView):
    """Public feed of the newest published announcements for logged-in users."""

    serializer_class = AnnouncementSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "options"]

    @extend_schema(
        summary="List published announcements",
        description=(
            "Returns only announcements with status=PUBLISHED, ordered by "
            "published_at descending then created_at descending. Requires an "
            "authenticated user. Page-number pagination uses ?page= (20 per page). "
            "The renderer wraps the page in success/data/message."
        ),
        responses={
            200: OpenApiResponse(
                # OBJECT stops drf-spectacular from applying its own pagination
                # wrapper on top of D1's renderer envelope. The example below is
                # the exact wire shape: success/data.{count,next,previous,results}.
                response=OpenApiTypes.OBJECT,
                description="A paginated list of published announcements.",
                examples=[
                    OpenApiExample(
                        "Paginated published announcements",
                        value=LIST_EXAMPLE,
                        response_only=True,
                    )
                ],
            ),
            **_error_responses(),
        },
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        return Announcement.objects.filter(
            status=Announcement.Status.PUBLISHED
        ).order_by("-published_at", "-created_at")


class AnnouncementCreateView(generics.CreateAPIView):
    """Admin-only announcement creation."""

    serializer_class = AnnouncementSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    http_method_names = ["post", "options"]

    @extend_schema(
        summary="Create an announcement (ADMIN only)",
        description=(
            "Creates an announcement and sets created_by to the authenticated "
            "user. Sending published_at or created_by is ignored. When status "
            "is PUBLISHED and published_at is empty, the server stamps it with "
            "the current time."
        ),
        request=AnnouncementSerializer,
        examples=[
            OpenApiExample(
                "Create a published announcement",
                value={
                    "title": "Round 1 starts at 9 AM",
                    "body": "Please join the competition lobby by 8:45 AM.",
                    "status": "PUBLISHED",
                },
                request_only=True,
            )
        ],
        responses={
            201: OpenApiResponse(
                response=AnnouncementEnvelope,
                description="Announcement created.",
                examples=[
                    OpenApiExample(
                        "Created announcement",
                        value=SUCCESS_EXAMPLE,
                        response_only=True,
                    )
                ],
            ),
            **_error_responses(),
        },
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class AnnouncementUpdateView(generics.UpdateAPIView):
    """Admin-only announcement editing. PATCH only; no PUT and no DELETE."""

    serializer_class = AnnouncementSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    http_method_names = ["patch", "options"]
    queryset = Announcement.objects.all()

    @extend_schema(
        summary="Partially update an announcement (ADMIN only)",
        description=(
            "PATCH-only admin edit endpoint. Moving status to PUBLISHED stamps "
            "published_at with the current time when it is empty. "
            "Client-supplied created_by and published_at values are ignored."
        ),
        request=AnnouncementSerializer,
        examples=[
            OpenApiExample(
                "Publish a draft announcement",
                value={"status": "PUBLISHED"},
                request_only=True,
            )
        ],
        responses={
            200: OpenApiResponse(
                response=AnnouncementEnvelope,
                description="Announcement updated.",
                examples=[
                    OpenApiExample(
                        "Updated announcement",
                        value=SUCCESS_EXAMPLE,
                        response_only=True,
                    )
                ],
            ),
            **_error_responses(),
        },
    )
    def patch(self, request, *args, **kwargs):
        return super().patch(request, *args, **kwargs)

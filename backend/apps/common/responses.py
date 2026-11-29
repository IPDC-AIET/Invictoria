"""Shared DRF response renderer — owners D1 + D6."""
from rest_framework.renderers import JSONRenderer


class SuccessEnvelopeRenderer(JSONRenderer):
    """Wrap successful API responses in the common success envelope.

    Errors are left untouched: ``apps.common.exceptions.api_exception_handler``
    already produces the contract error envelope. 204 responses stay empty.
    """

    def render(self, data, accepted_media_type=None, renderer_context=None):
        context = renderer_context or {}
        response = context.get("response")
        status_code = getattr(response, "status_code", None)

        if status_code == 204:
            return super().render(None, accepted_media_type, renderer_context)
        if status_code is not None and status_code >= 400:
            return super().render(data, accepted_media_type, renderer_context)

        envelope = {"success": True, "data": data, "message": ""}
        return super().render(envelope, accepted_media_type, renderer_context)

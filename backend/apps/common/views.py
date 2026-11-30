"""Infrastructure endpoints — owner D6 with D1."""
from django.http import JsonResponse


def health(request):
    """Lightweight liveness probe for process monitors."""
    return JsonResponse({"status": "ok"})

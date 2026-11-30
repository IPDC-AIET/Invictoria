"""backend/apps/common/pagination.py — owner D1 + D6.

Shared pagination for canonical DRF list endpoints.
Contract: docs/03-api-contract-v1.md
"""
from rest_framework.pagination import PageNumberPagination


class ApiPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100
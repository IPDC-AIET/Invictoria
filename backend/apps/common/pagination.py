"""backend/apps/common/pagination.py — owner D1 + D6.

TODO D1 + D6: Add shared response/error conventions, permissions and pagination.
Contract: docs/03-api-contract-v1.md
"""
from rest_framework.pagination import PageNumberPagination


class ApiPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100
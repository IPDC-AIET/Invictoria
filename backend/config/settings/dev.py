"""Local development settings — owner D1."""
from .base import *  # noqa: F401,F403

# The canonical PostgreSQL schema has no token_blacklist tables, and admin
# tokens cannot satisfy OutstandingToken's FK to the canonical users table.
# Logout still works; it simply skips revocation in local development.
INSTALLED_APPS = [
    app for app in INSTALLED_APPS if app != "rest_framework_simplejwt.token_blacklist"
]

DEBUG = True
ALLOWED_HOSTS = list(ALLOWED_HOSTS) + ["testserver"]
CORS_ALLOWED_ORIGINS = list(CORS_ALLOWED_ORIGINS) + [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
    "http://localhost:4000",
    "http://127.0.0.1:4000",
    "http://localhost:4001",
    "http://127.0.0.1:4001",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

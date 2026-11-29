"""Local development settings — owner D1."""
from .base import *  # noqa: F401,F403

DEBUG = True
ALLOWED_HOSTS = list(ALLOWED_HOSTS) + ["testserver"]
CORS_ALLOWED_ORIGINS = list(CORS_ALLOWED_ORIGINS) + [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

"""Test settings — isolated SQLite database, canonical tables via pytest fixtures."""

import tempfile
from pathlib import Path

from .base import *  # noqa: F401,F403

DEBUG = False
ALLOWED_HOSTS = list(ALLOWED_HOSTS) + ["testserver"]

# The canonical identity tables are database-owned and created by test fixtures.
# SimpleJWT's blacklist data migration queries AUTH_USER_MODEL during `migrate`,
# before those fixtures can run, so skip it in the isolated test settings.
INSTALLED_APPS = [
    app for app in INSTALLED_APPS if app != "rest_framework_simplejwt.token_blacklist"
]

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}

PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]

# Keep tests independent of any developer .env R2 configuration.
PAYMENT_MEDIA_BACKEND = "filesystem"

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "invictoria-tests",
    }
}

MEDIA_ROOT = Path(tempfile.gettempdir()) / "invictoria-test-media"

# WhiteNoise warns when STATIC_ROOT does not exist; keep isolated tests quiet.
STATIC_ROOT = Path(tempfile.gettempdir()) / "invictoria-test-staticfiles"
STATIC_ROOT.mkdir(parents=True, exist_ok=True)

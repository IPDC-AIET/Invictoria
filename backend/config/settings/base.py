"""Shared Django settings — owner D1.

Every value that differs per environment comes from the environment/.env.
Database tables are owned by the database team; models use managed=False.
"""
from datetime import timedelta
from pathlib import Path

import environ

BASE_DIR = Path(__file__).resolve().parent.parent.parent

env = environ.Env()
env.read_env(BASE_DIR / ".env")

SECRET_KEY = env("DJANGO_SECRET_KEY", default="dev-only-insecure-secret-change-me")
DEBUG = env.bool("DJANGO_DEBUG", default=False)
ALLOWED_HOSTS = env.list("DJANGO_ALLOWED_HOSTS", default=["localhost", "127.0.0.1"])

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "corsheaders",
    "drf_spectacular",
    "apps.common",
    "apps.users",
    "apps.teams",
    "apps.payments",
    "apps.competition",
    "apps.scores",
    "apps.announcements",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "apps.common.db_context.PostgresActorContextMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

DATABASES = {
    "default": env.db_url(
        "DATABASE_URL",
        default="postgres://postgres:postgres@localhost:5432/invictoria",
    )
}

AUTH_USER_MODEL = "users.User"
AUTHENTICATION_BACKENDS = ["apps.users.backends.CaseInsensitiveEmailBackend"]
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

REST_FRAMEWORK = {
    "DEFAULT_RENDERER_CLASSES": ("apps.common.responses.SuccessEnvelopeRenderer",),
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "apps.users.authentication.InvictoriaJWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": ("rest_framework.permissions.IsAuthenticated",),
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "apps.common.exceptions.api_exception_handler",
    "DEFAULT_PAGINATION_CLASS": "apps.common.pagination.ApiPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_THROTTLE_CLASSES": (
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ),
    "DEFAULT_THROTTLE_RATES": {
        "anon": "20/min",
        "user": "100/min",
        # Only used by views that explicitly set throttle_scope = "auth".
        "auth": "10/min",
        # Ready for D3's screenshot upload view (throttle_scope = "upload").
        "upload": "10/min",
    },
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=30),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "AUTH_HEADER_TYPES": ("Bearer",),
    "ROTATE_REFRESH_TOKENS": False,
    "BLACKLIST_AFTER_ROTATION": False,
}

CORS_ALLOWED_ORIGINS = env.list(
    "CORS_ALLOWED_ORIGINS",
    default=["http://localhost:3000", "http://localhost:3001", "http://localhost:5173"],
)
CORS_ALLOW_CREDENTIALS = False

# Django admin/login CSRF checks need the deployed backend origin (with scheme).
CSRF_TRUSTED_ORIGINS = env.list("CSRF_TRUSTED_ORIGINS", default=[])

# Render injects its public hostname; trust it without hard-coding the URL.
RENDER_EXTERNAL_HOSTNAME = env("RENDER_EXTERNAL_HOSTNAME", default="")
if RENDER_EXTERNAL_HOSTNAME and RENDER_EXTERNAL_HOSTNAME not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(RENDER_EXTERNAL_HOSTNAME)

SPECTACULAR_SETTINGS = {
    "TITLE": "Invictoria — Technical Debate Competition Platform API",
    "DESCRIPTION": "Django REST API for the 48-hour MVP. Contract: docs/03-api-contract-v1.md",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "ENUM_NAME_OVERRIDES": {
        "UserRoleEnum": "apps.users.models.User.Role",
        "AdminRoleEnum": "apps.users.admin_models.Admin.Role",
        "TeamApprovalStatusEnum": "apps.teams.models.Team.ApprovalStatus",
        "JoinRequestStatusEnum": "apps.teams.models.TeamJoinRequest.Status",
        "PaymentTypeEnum": "apps.payments.models.PaymentConfig.PaymentType",
        "PaymentStatusEnum": "apps.payments.models.MemberPayment.Status",
        "PublicationStatusEnum": "apps.announcements.models.Announcement.Status",
        "MatchStatusEnum": "apps.competition.models.Match.Status",
        "AnnouncementAudienceEnum": "apps.announcements.models.Announcement.Audience",
        "NotificationTypeEnum": "apps.common.models.Notification.Type",
    },
}

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

# Private upload storage for manual payment screenshots.
# Payment screenshots are private. Do NOT serve MEDIA_URL publicly.
# Serve files only through a permission-checked endpoint (admin or the owning team).
# Size and type validation is done in the payments serializer (D3) using these settings.
MEDIA_ROOT = BASE_DIR / env("MEDIA_ROOT", default="media")
MEDIA_URL = env("MEDIA_URL", default="/media/")
PAYMENT_PROOF_MAX_SIZE_MB = env.int("PAYMENT_PROOF_MAX_SIZE_MB", default=5)
PAYMENT_PROOF_ALLOWED_TYPES = env.list(
    "PAYMENT_PROOF_ALLOWED_TYPES",
    default=["image/jpeg", "image/jpg", "image/png", "image/webp"],
)

# Private payment files can live on any S3-compatible object store.
# Set PAYMENT_MEDIA_BACKEND=s3 in production (Cloudflare R2, Supabase Storage, ...).
# Without it, the filesystem backend is used, which matches local development.
PAYMENT_MEDIA_BACKEND = env("PAYMENT_MEDIA_BACKEND", default="filesystem").strip().lower()
R2_ACCOUNT_ID = env("R2_ACCOUNT_ID", default="")
R2_ACCESS_KEY_ID = env("R2_ACCESS_KEY_ID", default="")
R2_SECRET_ACCESS_KEY = env("R2_SECRET_ACCESS_KEY", default="")
R2_BUCKET_NAME = env("R2_BUCKET_NAME", default="")
R2_REGION = env("R2_REGION", default="auto")
# S3 URL style: virtual-hosted (Cloudflare R2, AWS S3) or path (Neon Object
# Storage and other path-style-only S3-compatible endpoints).
R2_ADDRESSING_STYLE = env("R2_ADDRESSING_STYLE", default="virtual").strip().lower()
R2_ENDPOINT_URL = env(
    "R2_ENDPOINT_URL",
    default=(
        f"https://{R2_ACCOUNT_ID}.r2.cloudflarestorage.com" if R2_ACCOUNT_ID else ""
    ),
)

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

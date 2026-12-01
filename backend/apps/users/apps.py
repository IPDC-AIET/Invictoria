from django.apps import AppConfig


class UsersConfig(AppConfig):
    default_auto_field = "django.db.models.UUIDField"
    name = "apps.users"
    label = "users"

    def ready(self):
        # Register drf-spectacular extensions for InvictoriaJWTAuthentication.
        from . import openapi  # noqa: F401

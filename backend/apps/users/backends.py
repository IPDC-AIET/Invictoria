"""Case-insensitive email authentication backend — owner D1."""
from django.contrib.auth import get_user_model
from django.contrib.auth.backends import ModelBackend


class CaseInsensitiveEmailBackend(ModelBackend):
    """Authenticate by email regardless of the casing supplied by the client.

    Emails are stored lower-case (see ``apps.users.models.User.save``), but
    clients may send any casing at login. Inheriting ModelBackend keeps the
    standard permission and ``get_user`` behaviour used by Django admin.
    """

    def authenticate(self, request, username=None, password=None, **kwargs):
        UserModel = get_user_model()
        if username is None:
            username = kwargs.get(UserModel.USERNAME_FIELD)
        if not username or password is None:
            return None

        email = str(username).strip().lower()
        try:
            user = UserModel._default_manager.get(email__iexact=email)
        except UserModel.DoesNotExist:
            # Match ModelBackend's timing-attack mitigation.
            UserModel().set_password(password)
            return None
        except UserModel.MultipleObjectsReturned:
            # Legacy case-variant rows are ambiguous; fail closed.
            return None

        if user.check_password(password) and self.user_can_authenticate(user):
            return user
        return None

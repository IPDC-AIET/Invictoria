"""drf-spectacular extensions for the canonical Invictoria JWT auth class."""

from drf_spectacular.contrib.rest_framework_simplejwt import SimpleJWTScheme


class InvictoriaJWTAuthenticationScheme(SimpleJWTScheme):
    """Document custom JWT auth with the standard SimpleJWT bearer scheme."""

    target_class = "apps.users.authentication.InvictoriaJWTAuthentication"
    name = "jwtAuth"

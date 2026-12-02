"""Auth routes for canonical user and admin identities."""

from django.urls import path

from .views import (
    AdminLoginView,
    AdminUserDetailView,
    AdminUserListView,
    AdminUserRoleUpdateView,
    LoginView,
    LogoutView,
    MeView,
    RefreshView,
    RegisterView,
)

urlpatterns = [
    path("auth/register", RegisterView.as_view(), name="auth-register"),
    path("auth/login", LoginView.as_view(), name="auth-login"),
    path("admin/auth/login", AdminLoginView.as_view(), name="admin-auth-login"),
    path("auth/token/refresh", RefreshView.as_view(), name="auth-refresh"),
    path("auth/me", MeView.as_view(), name="auth-me"),
    path("auth/logout", LogoutView.as_view(), name="auth-logout"),
    path("admin/users", AdminUserListView.as_view(), name="admin-user-list"),
    path("admin/users/<uuid:pk>", AdminUserDetailView.as_view(), name="admin-user-detail"),
    path("admin/users/<uuid:pk>/role", AdminUserRoleUpdateView.as_view(), name="admin-user-role"),
]

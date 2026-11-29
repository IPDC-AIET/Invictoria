from django.urls import path
from .views import RegisterView, LoginView, RefreshView, MeView, LogoutView

urlpatterns = [
    path("auth/register", RegisterView.as_view()),
    path("auth/login", LoginView.as_view()),
    path("auth/token/refresh", RefreshView.as_view()),
    path("auth/me", MeView.as_view()),
    path("auth/logout", LogoutView.as_view()),
]

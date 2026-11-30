"""Minimal Django admin registration for canonical identity tables."""

from django.contrib import admin

from .admin_models import Admin
from .models import User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("email", "full_name", "usn", "role", "is_active")
    list_filter = ("role", "is_active")
    search_fields = ("email", "full_name", "usn")
    ordering = ("email",)


@admin.register(Admin)
class AdminAccountAdmin(admin.ModelAdmin):
    list_display = ("email", "full_name", "role", "is_active")
    list_filter = ("role", "is_active")
    search_fields = ("email", "full_name")
    ordering = ("email",)

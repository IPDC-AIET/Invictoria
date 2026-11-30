"""Migration state for canonical identity mappings — tables remain database-owned.

``CreateModel`` with ``managed=False`` registers the models for Django's
migration graph (including django.contrib.auth's FK to AUTH_USER_MODEL) without
creating or altering the physical ``users``/``admins`` tables.
"""

import uuid

from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Admin",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=uuid.uuid4, editable=False, primary_key=True, serialize=False
                    ),
                ),
                ("password", models.CharField(db_column="password_hash", max_length=255)),
                ("email", models.CharField(max_length=255, unique=True)),
                ("full_name", models.CharField(blank=True, max_length=120)),
                ("role", models.CharField(default="ADMIN", max_length=20)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "managed": False,
                "db_table": "admins",
                "ordering": ("email",),
            },
        ),
        migrations.CreateModel(
            name="User",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=uuid.uuid4, editable=False, primary_key=True, serialize=False
                    ),
                ),
                ("password", models.CharField(db_column="password_hash", max_length=255)),
                ("email", models.CharField(max_length=255, unique=True)),
                ("full_name", models.CharField(max_length=120)),
                ("usn", models.CharField(max_length=20, unique=True)),
                ("department", models.CharField(max_length=80)),
                ("contact_number", models.CharField(max_length=15)),
                ("role", models.CharField(default="USER", max_length=20)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "managed": False,
                "db_table": "users",
                "ordering": ("email",),
            },
        ),
    ]

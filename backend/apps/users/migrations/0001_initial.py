"""No-op migration marker.

The canonical users and admins tables are owned by the database team and are
mapped with ``managed = False``. Django must not create or alter those tables.
"""

from django.db import migrations


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = []

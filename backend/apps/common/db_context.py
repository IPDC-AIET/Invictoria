"""PostgreSQL request-scoped actor context for DB views and audit triggers.

Canonical PostgreSQL triggers (`invictoria_audit_state_change`) and views
(`authorized_scores`) read `app.actor_admin_id` and `app.actor_user_id`.
Setting them cleanly per request/actor (and always clearing in `finally`)
prevents connection-pool leakage while leaving SQLite tests unaffected.
"""

from django.db import DatabaseError, connection

from apps.users.admin_models import Admin


def set_postgres_actor(actor) -> None:
    """Bind the verified request actor's UUID onto the PostgreSQL session."""
    if connection.vendor != "postgresql":
        return
    if actor is None or not getattr(actor, "is_authenticated", False):
        clear_postgres_actor()
        return

    actor_pk = getattr(actor, "pk", None)
    if not actor_pk:
        clear_postgres_actor()
        return

    if isinstance(actor, Admin) or getattr(actor, "role", None) in {"ADMIN", "SUPER_ADMIN"}:
        admin_val = str(actor_pk)
        user_val = ""
    else:
        admin_val = ""
        user_val = str(actor_pk)

    is_local = bool(connection.in_atomic_block)
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT set_config('app.actor_admin_id', %s, %s), "
            "set_config('app.actor_user_id', %s, %s)",
            [admin_val, is_local, user_val, is_local],
        )


def clear_postgres_actor() -> None:
    """Clear request-scoped actor GUCs on PostgreSQL connections."""
    if connection.vendor != "postgresql":
        return
    try:
        if connection.connection is None:
            return
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT set_config('app.actor_admin_id', '', false), "
                "set_config('app.actor_user_id', '', false)"
            )
    except DatabaseError:
        # Avoid masking an outer request error if the DB connection dropped.
        pass


def lock_for_update(queryset):
    """Lock only the root table when the DB backend supports FOR UPDATE OF.

    PostgreSQL rejects bare ``SELECT ... FOR UPDATE`` whenever
    ``select_related`` adds a ``LEFT OUTER JOIN`` for nullable foreign keys
    (such as ``Team.member_2`` or ``Team.assigned_volunteer``). Restricting
    the lock to ``self`` avoids ``NotSupportedError`` on PostgreSQL while
    preserving plain ``select_for_update()`` on backends like SQLite.
    """
    if connection.features.has_select_for_update_of:
        return queryset.select_for_update(of=("self",))
    return queryset.select_for_update()


class PostgresActorContextMiddleware:
    """Ensure PostgreSQL actor GUCs never leak across pooled requests."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        clear_postgres_actor()
        try:
            if getattr(request, "user", None) is not None and getattr(
                request.user, "is_authenticated", False
            ):
                set_postgres_actor(request.user)
            return self.get_response(request)
        finally:
            clear_postgres_actor()

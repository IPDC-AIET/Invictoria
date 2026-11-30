# Competition app notes

- `Event` maps the canonical `events` table and uses server time for `registration_is_open` and `is_current`.
- `Round` maps the event-scoped `rounds` table (`managed=False`, UUID PK, event FK, event-scoped unique `name`/`sequence`, nullable `starts_at`/`ends_at`, `status` DRAFT/PUBLISHED, server-set `published_at`, `is_scoring_open`).
- `GET /api/v1/events/current` returns the current event by server time with rounds visible to the caller; non-admins see published rounds only.
- Do not add Django migrations for database-owned tables. Schema changes belong in `database/change-requests/`.

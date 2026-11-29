# Competition app notes

- Rounds remapped to DB schema `database/schema/003-rounds-matches.sql` (`rounds` table): `managed=False`, UUID PK, global unique `name`/`sequence`, nullable `starts_at`/`ends_at`, `status` DRAFT/PUBLISHED, `published_at`, no `competition` FK, no `topic_id` mapped yet.
- `GET /api/v1/events/current` is kept but returns 404 until an events table is approved; `Competition` model remains unmanaged placeholder with TODO.
- Confirm with DB/lead before adding Django migrations for managed tables.

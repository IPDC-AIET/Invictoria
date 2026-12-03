# `database/` — PostgreSQL schema and data

The database team owns schema design and management. Engine: **PostgreSQL**. Connection is supplied to Django through `DATABASE_URL`.

## Ownership

| ID | Name | Owns |
|---|---|---|
| DB1 | akash | `schema/001-topics-admin.sql`, `change-requests/` |
| DB2 | avin | `schema/002-teams.sql` |
| DB3 | soham | `schema/003-rounds-matches.sql` |
| DB4 | manju | `schema/004-scores-leaderboard.sql`, `queries/`, `seeds/`, `backups/` |

Project-owner-assigned database-wide files: `schema/000-core.sql`, `schema/002-announcements.sql`, `schema/007-indexes.sql`, `migrations/006-canonical-platform.sql`.

## Folder map

| Path | Purpose |
|---|---|
| `schema/` | Numbered owner-specific DDL files plus final maintenance indexes |
| `migrations/` | Ordered canonical migrations approved through change requests |
| `queries/` | Reviewed reporting queries (leaderboard) |
| `seeds/` | Sample development data |
| `change-requests/` | Proposed/applied schema changes — see its README |
| `backups/` | Backup conventions — see its README |

## Canonical apply order

1. `schema/000-core.sql`
2. `schema/001-topics-admin.sql`
3. `schema/002-teams.sql`
4. `schema/002-announcements.sql`
5. `schema/003-rounds-matches.sql`
6. `schema/004-scores-leaderboard.sql`
7. `migrations/006-canonical-platform.sql` — compatibility/safety migration for partially applied databases
8. `schema/007-indexes.sql`
9. `migrations/008-medium-priority-fixes.sql` — audit, constraint and column fixes that assume the canonical schema above
10. `migrations/010-admin-role-restored.sql` — restores `ADMIN` alongside `SUPER_ADMIN`
11. `migrations/011-fix-join-request-accept-trigger.sql` — fixes join-request acceptance trigger recursion/rejection checks

`migrations/009-super-admin-only.sql` is a historical consolidation migration and must be skipped on a fresh database. It requires an existing `superadmin@invictoria.demo` row, so applying it to an empty database aborts. See `../docs/10-deployment.md` for the production apply commands.

Optional local demo data after the canonical schema:

```text
seeds/001-canonical-demo.sql
```

Do **not** apply `schema/001-core.sql` or `migrations/005-team-module.sql` on a fresh canonical database. They are legacy references from earlier gateway/flexible-team tracks and remain only for review.

## Rules

- Edit only your own schema file unless the project owner assigns broader database work.
- Never commit credentials or real database dumps.
- Backend developers must not create or alter tables directly; use `change-requests/`.
- Do not rename columns without announcing it to the backend and frontend owners.
- IDs are UUID everywhere. Django's `users.User` must be remapped to UUID or bridged before backend integration.

For the full table-by-table website database reference, see [`change-requests/database.md`](change-requests/database.md).

Current status: canonical schema, migration, demo seed and change requests are complete, syntax-validated, and apply-tested in a temporary PostgreSQL-compatible engine (23 checks passed). Live apply to the project database is pending `DATABASE_URL` credentials. See [`../docs/04-database-contract.md`](../docs/04-database-contract.md).

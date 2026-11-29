# `database/` — PostgreSQL schema and data

The database team owns schema design and management. Engine: **PostgreSQL**. Connection is supplied to Django through `DATABASE_URL`.

## Ownership

| ID | Name | Owns |
|---|---|---|
| DB1 | akash | `schema/001-topics-admin.sql`, `change-requests/` |
| DB2 | avin | `schema/002-teams.sql` |
| DB3 | soham | `schema/003-rounds-matches.sql` |
| DB4 | manju | `schema/004-scores-leaderboard.sql`, `queries/`, `seeds/`, `backups/` |

## Folder map

| Path | Purpose |
|---|---|
| `schema/` | Numbered owner-specific DDL files |
| `queries/` | Reviewed reporting queries (leaderboard) |
| `seeds/` | Sample development data |
| `change-requests/` | Proposed schema changes — see its README |
| `backups/` | Backup conventions — see its README |

## Apply order

1. `001-topics-admin.sql`
2. `002-teams.sql`
3. `003-rounds-matches.sql`
4. `004-scores-leaderboard.sql`

## Rules

- Edit only your own schema file.
- Never commit credentials or real database dumps.
- Backend developers must not create or alter tables directly; use `change-requests/`.
- Do not rename columns without announcing it to the backend and frontend owners.

Current status: all SQL files parse successfully; live apply is pending `DATABASE_URL` credentials. See [`../docs/04-database-contract.md`](../docs/04-database-contract.md).

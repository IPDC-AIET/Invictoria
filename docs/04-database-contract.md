# Database Contract — Invictoria

Engine: **PostgreSQL**  
Schema ownership: **DB team (DB1–DB4)**  
Backend ownership: application-side data access and business logic only.

> The backend must not create or alter tables independently. Schema changes go through `database/change-requests/`.

---

## 1. Database team ownership

| ID | Name | Owns | Scope |
|---|---|---|---|
| DB1 | akash | `database/schema/001-topics-admin.sql`, `database/change-requests/**` | topics + admin tables |
| DB2 | avin | `database/schema/002-teams.sql` | teams + team members |
| DB3 | soham | `database/schema/003-rounds-matches.sql` | rounds + matches |
| DB4 | manju | `database/schema/004-scores-leaderboard.sql`, `database/queries/**`, `database/seeds/**`, `database/backups/**` | scores + leaderboard |

Apply order:

1. `001-topics-admin.sql`
2. `002-teams.sql`
3. `003-rounds-matches.sql`
4. `004-scores-leaderboard.sql`

---

## 2. Current schema files

### `001-topics-admin.sql` — DB1

- `admins`
- `topics`
- enum `topic_status`
- index `idx_topics_status_published`

### `002-teams.sql` — DB2

- `teams`
- `team_members`
- enum `approval_status`
- indexes on approval status and team member team id

### `003-rounds-matches.sql` — DB3

- `rounds`
- `matches`
- enums `round_status`, `match_status`
- indexes on round status/sequence and matches by round

### `004-scores-leaderboard.sql` — DB4

- `scores`
- view `leaderboard`
- indexes on scores by round/team and by team

---

## 3. Backend mapping

| Backend app | Owner | Tables it must map to |
|---|---|---|
| `users` | D1 | `admins` / final user-role table — decision pending |
| `teams` | D2 | `teams`, `team_members` |
| `payments` | D3 | payment tables — **not yet assigned in schema files** |
| `competition` | D4 | `topics`, `rounds`, `matches` |
| `scores` | D5 | `scores`, `leaderboard` view |
| `announcements` | D6 | announcement table — **not yet assigned in schema files** |

---

## 4. Items from the platform specification

The broader specification defines these tables. They are not all present in the current four owner files.

| Spec table | Current status | Required decision |
|---|---|---|
| `users` | Not a dedicated file; `admins` exists | Decide one users table vs separate admins |
| `events` | No dedicated file | Assign owner if events are separate from rounds/topics |
| `teams` | Present in `002-teams.sql` | Confirm 2-member vs 1–4 rule |
| `team_join_requests` | Missing | Deferred unless 2-member join flow is approved |
| `rounds` | Present in `003-rounds-matches.sql` | Confirm field names with D4 |
| `scores` | Present in `004-scores-leaderboard.sql` | Confirm criteria and max marks |
| `notifications` | Missing | Deferred beyond MVP |
| `certificates` | Missing | Deferred beyond MVP |
| `audit_logs` | Missing | Deferred beyond MVP |
| payments / webhook events | Missing from current four files | Assign a DB owner before D3 implementation |
| announcements | Missing from current four files | Assign a DB owner before D6 implementation |

---

## 5. Required integration information from DB team

- PostgreSQL version, host, port and database name.
- Secure development credentials via environment variables.
- Final table names, column names, types and nullability.
- Primary keys, foreign keys, unique constraints and indexes.
- User roles and team ownership relationships.
- Registration approval and payment status fields.
- Payment order/payment identifiers and webhook event fields.
- Competition, round, score and announcement schema.
- Sample development records.
- Change-request process.

---

## 6. Environment variable

`DATABASE_URL` is used by Django settings.

Example:

```text
postgresql://USER:PASSWORD@HOST:5432/DATABASE_NAME
```

Never commit real credentials. Use `.env.example` only.

---

## 7. Validation performed

- All SQL files parse with the PostgreSQL parser (`pglast`).
- Live database apply was not performed because no `DATABASE_URL` / server credentials were supplied.
- Schema ownership matches `contributors.json` and `.github/CODEOWNERS`.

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
| `payments` | D3 | payment-proof + admin-approval tables; schema ownership **not yet assigned**; see payment-model rework note below |
| `competition` | D4 | `topics`, `rounds`, `matches` |
| `scores` | D5 | `scores`, `leaderboard` view |
| `announcements` | D6 | announcement table — **not yet assigned in schema files** |

### Payment model rework (documentation change; no SQL edited here)

**No payment gateway (no Stripe, no Razorpay).** Documented flow: static **QR code** → user uploads **payment image (proof)** → **admin approval in admin panel** → **confirmed ticket in user dashboard**. Payment status is **separate** from team approval status. See `docs/08` #20, `docs/03` §4.

Proposed payment schema (names/fields TODO; finalize via `database/change-requests/`, assign a DB owner):

- `payments` / `payment_submissions`: `id`, `team_id`, `proof_image` (stored upload path/URL; secure; retention TODO), `payment_reference` (UTR; requirement TODO), `amount`, `currency`, `status` (proposed `PAYMENT_NOT_SUBMITTED/PAYMENT_SUBMITTED/PAYMENT_APPROVED/PAYMENT_REJECTED`), `submitted_at`, `reviewed_by`, `reviewed_at`, `rejection_reason`, `ticket_id`, timestamps. TODO confirm whether amount comes from config vs recorded.
- confirmed ticket: `ticket_id`, `payment_id`/`team_id`, `event`, `issued_at`, `status`. TODO confirm contents.
- **Remove/adapt for no-gateway model:** `razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`, `payment_orders`, `order_status`, `webhook_events`, `stripe_session_id`. **Not editing SQL in this docs-scoped change.**

**Discrepancy to reconcile (not fixed here):** this file currently lists only the four owner files and says payment tables are unassigned, but `database/schema/001-core.sql` on disk (stated owner DB1; not listed in `contributors.json` and not in the list above) already creates `users`, a separate `teams`, `payment_orders`, `payments`, `webhook_events`, `payment_status`, `order_status`; `database/schema/002-teams.sql` also defines `teams`; and `database/migrations/005-team-module.sql` (unowned) defines a different `teams` incl. `payment_status` + `stripe_session_id`. Canonical-track decision + DB owner + dropping `stripe_session_id` are DB-team follow-ups via `database/change-requests/`.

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
| payments / payment proof | Missing from current four files | Assign a DB owner before D3 implementation. **No webhook-events table is needed in the new no-payment-gateway model.** |
| announcements | Missing from current four files | Assign a DB owner before D6 implementation |

---

## 5. Required integration information from DB team

- PostgreSQL version, host, port and database name.
- Secure development credentials via environment variables.
- Final table names, column names, types and nullability.
- Primary keys, foreign keys, unique constraints and indexes.
- User roles and team ownership relationships.
- Registration approval and payment status fields.
- Payment proof upload, admin review and confirmed-ticket identifier/status fields.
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

# `database/seeds/` — canonical demo data

Owner: **DB4 (manju)**.

`001-canonical-demo.sql` is a repeatable local-development seed approved by CR-005. It uses fixed UUIDs and idempotent upserts, so it can be re-applied while developing.

## Apply order

Run it only after the canonical schema and migration:

```powershell
psql "$env:DATABASE_URL" -f database/schema/000-core.sql
psql "$env:DATABASE_URL" -f database/schema/001-topics-admin.sql
psql "$env:DATABASE_URL" -f database/schema/002-teams.sql
psql "$env:DATABASE_URL" -f database/schema/002-announcements.sql
psql "$env:DATABASE_URL" -f database/schema/003-rounds-matches.sql
psql "$env:DATABASE_URL" -f database/schema/004-scores-leaderboard.sql
psql "$env:DATABASE_URL" -f database/migrations/006-canonical-platform.sql
psql "$env:DATABASE_URL" -f database/schema/007-indexes.sql
psql "$env:DATABASE_URL" -f database/migrations/008-medium-priority-fixes.sql
psql "$env:DATABASE_URL" -f database/migrations/009-super-admin-only.sql
psql "$env:DATABASE_URL" -f database/migrations/010-admin-role-restored.sql
psql "$env:DATABASE_URL" -f database/seeds/001-canonical-demo.sql
```

## Demo accounts

All accounts use password: `DemoPass123!`

| Table | Email | Role |
|---|---|---|
| `admins` | `superadmin@invictoria.demo` | `SUPER_ADMIN` |
| `admins` | `admin@invictoria.demo` | `ADMIN` |
| `users` | `volunteer@invictoria.demo` | `VOLUNTEER` |
| `users` | `leader@invictoria.demo` | `PARTICIPANT` |
| `users` | `member@invictoria.demo` | `PARTICIPANT` |
| `users` | `solo@invictoria.demo` | `PARTICIPANT` |
| `users` | `requester@invictoria.demo` | `USER` |

Admins and users are separate tables. The backend must route login/role checks to the correct table or add an auth mapping layer.

## What is seeded

- One completed demo event with server-managed times and venue.
- ₹50 solo, ₹100 pair, and ₹50 joiner `payment_config` rows with placeholder QR/payee values.
- One two-member approved team, one pending solo team, and one pending join request.
- Two published rounds, five criteria, one completed match, and criterion-level scores.
- A verified pair proof: one leader upload marks both members verified.
- A rejected solo proof plus a resubmitted active proof.
- Notifications, participation certificates, audit logs, chatbot FAQs, and admin/volunteer announcements.
- Rank-only public leaderboard data through `leaderboard_public`.

## Safety

- Demo data only. No real names, contacts, payment screenshots, UPI IDs, or credentials.
- QR paths are placeholders; no image file is committed or required.
- Do not apply this seed to production.
- The seed does not create gateway artifacts such as `payment_orders`, `webhook_events`, or `stripe_session_id`.

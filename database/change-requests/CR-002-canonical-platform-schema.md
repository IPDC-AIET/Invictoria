# CR-002: Canonical Invictoria platform schema

- **Requested by:** Project owner
- **Affected table(s):** users, admins, events, teams, team_join_requests, member_payments, payment_config, rounds, round_criteria, scores, notifications, certificates, audit_logs, chatbot_faqs, announcements
- **Change:** ADD + guarded ALTER
- **Reason:** Align the database with the agreed product plan: strict 2-member teams, manual QR payment proof, separate roles, private exact scores, public rankings, certificates, notifications, audit logs, chatbot FAQs, and server-time event locks.
- **Backward compatible:** No
- **Backend impact:** Django models/serializers/views must be remapped to the canonical tables. `users.User` must use UUID IDs or be mapped through an auth-id bridge.
- **Frontend impact:** API field names should remain role/privacy focused; no frontend schema is edited by this CR.
- **Status:** APPROVED

## Confirmed product decisions

| Topic | Decision |
|---|---|
| Canonical track | Keep the canonical owner schema files as the base and add ordered migrations. Mark `schema/001-core.sql` and `migrations/005-team-module.sql` as legacy references. |
| IDs | UUID everywhere. |
| Roles | `USER`, `PARTICIPANT`, `VOLUNTEER` in `users`; `ADMIN`, `SUPER_ADMIN` in `admins`. |
| Events | Multiple events with server-controlled `start_time`, `end_time`, and `is_completed`. |
| Teams | Strict 2 members using `leader_id` and nullable `member_2_id`. |
| Team name | Unique per event, trimmed and case-insensitive. |
| Volunteer assignment | One volunteer can be assigned to multiple teams. |
| Payments | Tracked per member. One leader `PAIR_TOTAL` proof marks both members verified; `proof_amount_paise` and `proof_owner_user_id` identify the shared proof. Rejected proofs remain in history. |
| QR/payee/amount | Stored in server-managed `payment_config`. |
| Scores | Criterion rows per round; backend aggregates totals/ranks. |
| Score privacy | Public view exposes ranks only; exact scores remain in private tables/backend-filtered APIs. |
| Support tables | notifications, certificates, audit_logs, chatbot_faqs. |

## Legacy files

The following remain in the repository for reference but are not canonical apply targets:

- `database/schema/001-core.sql`
- `database/migrations/005-team-module.sql`

They must not be applied on a fresh canonical database.

## Apply target

The canonical implementation is split into:

- `database/schema/000-core.sql` — users, events, payment config
- Owner schema files updated to final canonical shapes
- `database/migrations/006-canonical-platform.sql` — compatibility/safety migration for databases that were partially applied from older tracks

The migration uses guarded `CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, guarded enum creation, and `CREATE OR REPLACE FUNCTION` where safe.

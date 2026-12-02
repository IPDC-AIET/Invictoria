# Invictoria database reference

This file is the canonical inventory of the PostgreSQL database used by the Invictoria website. It is a **reference document**, not a change request. It is kept in `change-requests/` because the project requested that path.

Status: schema files and seed are complete and syntax-validated. Live apply is pending `DATABASE_URL` credentials.

## 1. Engine and conventions

| Topic | Decision |
|---|---|
| Engine | PostgreSQL 15+ |
| ID type | `uuid` everywhere |
| Connection | Django receives `DATABASE_URL`; the database team does not store credentials |
| Canonical track | Owner schema files plus ordered migrations |
| Roles | `USER`, `PARTICIPANT`, `VOLUNTEER` in `users`; `ADMIN`, `SUPER_ADMIN` in `admins` |
| Time rules | Event, registration, round, and scoring locks use server-side timestamps/flags |
| Leaderboard | 2-second API polling reads `leaderboard_public`; no paid WebSocket/Redis/Pusher service |
| Payments | Manual QR screenshot plus admin verification; no payment gateway |
| Certificates | Participation only |
| Legacy | `schema/001-core.sql` and `migrations/005-team-module.sql` are reference-only and must not be applied fresh |

## 2. Apply order

```text
schema/000-core.sql
schema/001-topics-admin.sql
schema/002-teams.sql
schema/002-announcements.sql
schema/003-rounds-matches.sql
schema/004-scores-leaderboard.sql
migrations/006-canonical-platform.sql
schema/007-indexes.sql
migrations/008-medium-priority-fixes.sql
migrations/010-admin-role-restored.sql
seeds/001-canonical-demo.sql   ← optional local development data
```

`migrations/009-super-admin-only.sql` is historical; skip it on a fresh database.

## 3. Complete object inventory

### 3.1 Core identity and event tables

| Object | Type | Used by the website for | Important fields and rules |
|---|---|---|---|
| `users` | Table | Participant, volunteer and spectator accounts; dashboards, teams, payments, notifications, certificates | `id uuid`, `email`, `full_name`, `usn`, `department`, `contact_number`, `password_hash`, `role`. Role check allows `USER`, `PARTICIPANT`, `VOLUNTEER`. Email and USN are unique case-insensitively. |
| `admins` | Table | Admin accounts; payment review, approvals, announcements, audit actions | `id uuid`, `email`, `password_hash`, `full_name`, `role`. Role check allows `ADMIN` and `SUPER_ADMIN`; `SUPER_ADMIN` is required for super-only actions. Email is unique case-insensitively. |
| `events` | Table | Multiple competitions; event pages, registration windows, results, certificates | `id uuid`, `title`, `description`, `venue`, `starts_at`, `ends_at`, `registration_closes_at`, `is_completed`, `currency`. All timing locks are evaluated by the backend using server time. |
| `payment_config` | Table | Server-managed payment UI data; QR image, payee UPI/name, fee amounts | `event_id`, `payment_type`, `amount_paise`, `currency`, `qr_image_path`, `payee_upi_id`, `payee_name`, `is_active`. Types: `SOLO` (₹50), `PAIR_TOTAL` (₹100), `JOINER` (₹50). One active row per event/type. |

### 3.2 Teams and join requests

| Object | Type | Used by the website for | Important fields and rules |
|---|---|---|---|
| `teams` | Table | Team creation, approval, leader/member view, volunteer assignment | `event_id`, `name`, `institution`, `team_size`, `leader_id`, `member_2_id`, `assigned_volunteer_id`, `approval_status`. Strict 1–2 members; `member_2_id` nullable; leader and member 2 must differ; name unique per event after trim + lowercase; one user can be in only one team per event; one volunteer can handle many teams. |
| `team_join_requests` | Table | Join requests, leader review notifications, join lifecycle | `team_id`, `event_id`, `requester_id`, `status`, `reviewed_by_user_id`, `reviewed_at`, `accepted_at`, `rejection_reason`. Status: `PENDING`, `ACCEPTED`, `REJECTED`. One pending request per requester/team. Full-team insert guard. Accept trigger fills `member_2_id` and rejects other pending requests for that team. |

### 3.3 Manual payments

| Object | Type | Used by the website for | Important fields and rules |
|---|---|---|---|
| `member_payments` | Table | Per-member proof upload, admin review, payment status, pair verification | `event_id`, `team_id`, `user_id`, `amount_paise`, `currency`, `payment_type`, `proof_amount_paise`, `proof_owner_user_id`, `status`, `proof_path`, `payment_reference`, `submitted_at`, `reviewed_by_admin_id`, `rejection_reason`. Status: `NOT_SUBMITTED`, `SUBMITTED`, `VERIFIED`, `REJECTED`. `payment_type`: `SOLO`, `PAIR_TOTAL`, `JOINER`. `amount_paise` is the member obligation (₹50); `proof_amount_paise` is the amount shown in the proof (₹100 for a pair proof). One leader `PAIR_TOTAL` proof verifies both member rows, with the same proof path/reference copied to both and `proof_owner_user_id` set to the leader. Rejected rows stay in history; the partial unique index allows one active non-rejected row per event/user. |

No gateway tables exist. There is no `payment_orders`, `webhook_events`, `stripe_session_id`, or webhook idempotency artifact.

### 3.4 Competition, rounds and scores

| Object | Type | Used by the website for | Important fields and rules |
|---|---|---|---|
| `topics` | Table | Debate topics shown on event/round pages | `title`, `description`, `status`, `created_by`, `published_at`. Status enum: `DRAFT`, `PUBLISHED`. |
| `rounds` | Table | Round schedule, published rounds, scoring windows | `event_id`, `topic_id`, `name`, `sequence`, `description`, `starts_at`, `ends_at`, `status`, `published_at`, `is_scoring_open`. Status enum: `DRAFT`, `PUBLISHED`. Name and sequence are unique per event. |
| `round_criteria` | Table | Admin-configured judging criteria, max marks and weights | `round_id`, `criterion_key`, `label`, `max_score`, `weight`, `sort_order`, `is_active`. Criterion key is unique per round. |
| `matches` | Table | Scheduled/live/completed team matchups | `round_id`, `team_a_id`, `team_b_id`, `scheduled_at`, `status`, `winner_team_id`. Status enum: `SCHEDULED`, `LIVE`, `COMPLETED`, `CANCELLED`. Teams A and B must differ. |
| `scores` | Table | Exact criterion-level points entered by admins/judges | `team_id`, `round_id`, `match_id`, `criterion_id`, `points`, `feedback`, `awarded_by`, `updated_by_user_id`, `updated_by_admin_id`. One row per team/round/match/criterion. `points` must be non-negative. Exact scores are private. |
| `leaderboard_public` | View | Public rank-only leaderboard used by 2-second polling | Columns: `event_id`, `round_id`, `rank_position`, `team_id`, `team_name`, `status`. Uses `rank()`; ties share a rank. No points, marks, feedback, criteria, payment or volunteer data. |
| `leaderboard` | View | Backward-compatible alias of `leaderboard_public` | Same rank-only columns as `leaderboard_public`. It is safe for legacy read endpoints only if they do not expect exact scores. |
| `authorized_scores` | View | Backend-filtered exact-score APIs for admins/authorized users | Columns: `event_id`, `round_id`, `team_id`, `team_name`, `criterion_id`, `criterion_label`, `points`, `feedback`, `updated_at`, updater IDs. Must be filtered by backend role/team rules before response. |
| `queries/leaderboard.sql` | Query | Reviewed public leaderboard read query | Selects only rank/team/status columns from `leaderboard_public`. |

### 3.5 Notifications, certificates, audit and chatbot

| Object | Type | Used by the website for | Important fields and rules |
|---|---|---|---|
| `announcements` | Table | Admin/volunteer notices and event updates | `title`, `body`, `status`, `published_at`, `author_user_id`, `author_admin_id`, `created_by`, `event_id`, `audience`. Exactly one canonical author must exist: volunteer via `author_user_id`, or admin via `author_admin_id`. Legacy `created_by` is allowed only if both canonical author fields are null. Audience: `ALL`, `EVENT`. |
| `notifications` | Table | Inbox for join, payment, score, certificate and system events | `user_id`, `event_id`, `type`, `title`, `body`, `related_id`, `is_read`. Types: `JOIN_REQUEST`, `PAYMENT`, `SCORE`, `CERTIFICATE`, `ANNOUNCEMENT`, `SYSTEM`, `ROLE_PROMOTION`, `VOLUNTEER_ASSIGNMENT`. |
| `certificates` | Table | Participation certificate issue/verification | `user_id`, `event_id`, `team_id`, `verification_code`, `achievement_label`, `issued_at`. `achievement_label` is always `Participation` in the canonical product. Verification code and user/event pair are unique. |
| `audit_logs` | Table | Security/accountability trail | `actor_user_id` or `actor_admin_id` (exactly one), `action`, `target_team_id`, `target_user_id`, `changes_json`. Must log payment verification, score changes, team decisions, and admin role actions. |
| `chatbot_faqs` | Table | Editable static Q/A knowledge base for the website chatbot | `question`, `answer`, `category`, `is_active`. Backend injects live event, round, venue and published announcement context. |

## 4. Website flow mapped to tables

| Website flow | Tables/views used |
|---|---|
| Login and role routing | `users`, `admins` |
| Profile completion | `users` |
| Create team / join team | `users`, `events`, `teams`, `team_join_requests`, `notifications`, `audit_logs` |
| Admin approval / volunteer assignment | `admins`, `teams`, `notifications`, `audit_logs` |
| QR fee display | `payment_config` |
| Screenshot upload and resubmission | `member_payments`, `payment_config`, `notifications` |
| Admin payment verification | `member_payments`, `admins`, `notifications`, `audit_logs` |
| Rounds and schedule | `events`, `topics`, `rounds`, `round_criteria`, `matches` |
| Judge/admin score entry | `scores`, `round_criteria`, `audit_logs` |
| Public leaderboard polling | `leaderboard_public` or `leaderboard`, `queries/leaderboard.sql` |
| Authorized exact-score view | `authorized_scores` with backend role filtering |
| Announcements | `announcements`, `notifications`, `audit_logs` |
| Certificate generation/verification | `certificates`, `notifications` |
| Chatbot | `chatbot_faqs`, `events`, `rounds`, `announcements` |

## 5. Privacy and safety rules

1. Public endpoints must never read `scores` or `authorized_scores` directly.
2. Public leaderboard responses contain only rank/team/status; exact score fields are blocked.
3. Payment proof paths and references are admin/owner-only data.
4. Admin actions that change payment, score, team or role state must write `audit_logs`.
5. Event/round/scoring locks use server time; clients cannot unlock by sending dates.
6. Certificates are participation-only; no winner/runner-up label should be generated.
7. No paid service data is stored: no gateway order IDs, webhook events, Redis keys or Pusher channels.
8. Demo seed data is fictional and must never be applied to production.

## 6. Backend integration notes

- The canonical DB uses UUID primary keys everywhere. The Django `User` model already uses `UUIDField` as its primary key — no bridge is needed.
- `admins` and `users` are separate identity tables. Login and permission code must know which table owns `ADMIN`/`SUPER_ADMIN` versus `USER`/`PARTICIPANT`/`VOLUNTEER`.
- Before returning exact scores, check role, event completion, round publication, and whether the requester owns the team or is an admin.
- Rank polling should call a read endpoint backed by `leaderboard_public`; the 2-second interval is a client timing choice, not a database subscription.
- Payment verification must be a server-side state transition. The browser must never send amounts, payee details, or verified status.

## 7. Legacy files

Do not apply these on a fresh canonical database:

| File | Why it is legacy |
|---|---|
| `schema/001-core.sql` | Earlier gateway/flexible schema track; superseded by `000-core.sql` and `006-canonical-platform.sql`. |
| `migrations/005-team-module.sql` | Earlier flexible team module; superseded by the strict 2-member `teams` model. |

They are retained for review only and are not deleted.

## 8. Validation

```text
python -c "import pathlib,pglast; files=sorted(pathlib.Path('database').rglob('*.sql')); [pglast.parse_sql(p.read_text(encoding='utf-8')) for p in files]; print('PASS',len(files),'SQL files')"
```

Last result: `PASS 12 SQL files`.

### Runtime apply test

The canonical files and seed were applied twice in a temporary PostgreSQL-compatible PGlite engine:

- All 9 apply steps succeeded.
- Seed re-apply was idempotent; all table counts stayed identical.
- 23 runtime checks passed, covering rank-only public leaderboard, exact-score view, pair proof sharing, rejected-proof resubmission, event-scoped team membership, case-insensitive team names, join acceptance trigger persistence, related pending-request rejection, admin/volunteer announcement authors, participation-only certificates, and absence of gateway tables.
- The test harness omitted only `CREATE EXTENSION IF NOT EXISTS pgcrypto` because that extension is not bundled in PGlite; `gen_random_uuid()` is core PostgreSQL 13+ and worked unchanged.

Live apply to the project PostgreSQL instance has not been run because no `DATABASE_URL` credentials were supplied.

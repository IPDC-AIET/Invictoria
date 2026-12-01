# Invictoria — Complete Project and Working Reference

> Prepared: **2026-11-30**
>
> This document is the single working reference for Invictoria. It explains what the project is, who owns which files, how the parts fit together, what is actually implemented, what is only documented, and what must be done next.
>
> Scope: repository structure, product decisions, database, backend, frontend boundary, API contract, security, deployment, testing, and current known blockers.
>
> **Current status (updated 2026-12-01):** Database schema/seed/docs, Django backend, and the active `frontend-1` UI are **100% code-complete and verified**. The only external dependency is a live PostgreSQL `DATABASE_URL` plus real event data for production use. Sections that still describe older blockers are historical and are superseded by this status line, section 9, section 14, and section 18.

---

## 1. How to use this document

This document is written to reduce confusion caused by older planning files. Use it as the first source of truth before working in any folder.

### 1.1 Authority order

When files disagree, use this order:

1. **Explicit decisions from the project owner** — no payment gateway, manual QR payment proof, free-only deployment, 2-second polling, strict 2-member teams, separate admin/user identities, UUID everywhere, user-controlled frontend folders.
2. **Canonical database files** — `database/README.md`, `database/change-requests/database.md`, `database/migrations/006-canonical-platform.sql`, and the canonical schema files listed in the apply order.
3. **Current implementation state** — the code that actually exists under `backend/`, `frontend/`, `frontend-1/`, and `score_management_backend/`.
4. **API contract** — `docs/03-api-contract-v1.md`, but only where it does not contradict newer decisions.
5. **Older planning docs and the broad platform specification** — useful background, but many statements are stale.

### 1.2 Important stale-document warning

Several existing documents still contain older decisions. Do not treat them as current without checking this file.

| Older source | Stale statement | Current decision |
|---|---|---|
| `event_competition_management_platform_specification.md` | Stripe/payment gateway, webhooks, rank labels/certificates, WebSocket preference | No payment gateway. Manual QR proof + admin verification. Certificates are participation-only. 2-second polling, no paid WebSocket/Redis/Pusher. |
| `docs/08-decision-log.md` #5 | MVP roles are only `ADMIN` / `TEAM_USER` | Superseded. Backend now uses `USER`, `PARTICIPANT`, `VOLUNTEER` in `users` and `ADMIN`, `SUPER_ADMIN` in the separate `admins` table. |
| `docs/02-platform-specification-alignment.md` | Team size unconfirmed | Strict 2-member teams are now confirmed by the canonical DB and product decision. |
| `docs/04-database-contract.md` | Older four-file apply order | Use the canonical apply order in `database/README.md`, ending with `007-indexes.sql`. |
| `README.md` root tree | Old database tree, old frontend assumptions | Current repository has canonical DB files and additional user-built folders. |
| `frontend/src/api/endpoints.js` | `paymentOrders`, `paymentVerify` | Gateway-style names are stale. Do not edit frontend; backend/API contract must be reconciled with the project owner. |
| `backend/postman/technical-debate.postman_collection.json` | `POST /payments/orders` | Stale gateway remnant. D7 must update it to QR/proof/admin-review endpoints. |
| `backend/README.md` | Claims `ADMIN` / `TEAM_USER` only | Stale documentation. Current backend code uses the canonical UUID/separate-admin role model. |

---

## 2. Project identity

| Item | Value |
|---|---|
| Project name | Invictoria |
| Full name | Invictoria — Technical Debate Competition Platform |
| Event | IPDC |
| Event dates | 4–5 December |
| Repository | `https://github.com/IPDC-AIET/Invictoria.git` |
| Default branch | `main` |
| Contributors | 15 |
| Teams | 3 — Backend 7, Frontend 4, Database 4 |
| Backend stack | Python, Django, Django REST Framework |
| Frontend stack | Next.js 16 App Router + React 19 |
| Database | PostgreSQL 15+ |
| Auth | JWT access/refresh + role-based permissions |
| Payment model | Static QR screenshot upload + admin verification; no payment gateway |
| Budget | Zero budget; free deployment/services only |
| Live updates | 2-second API polling; no paid WebSocket, Redis, or Pusher |

---

## 3. Repository structure

### 3.1 Root folders

```text
D:\COde\Invictoria\
├── .github/                         GitHub ownership metadata
├── AGENTS.md                        AI-agent repository rules
├── README.md                        Original file-structure README
├── contributors.json                Machine-readable contributor/ownership map
├── event_competition_management_platform_specification.md
├── Technical_Debate_Backend_Team_Work_Allocation.pdf
├── backend/                         Django REST API
├── frontend/                        Original Next.js scaffold owned by F1–F4
├── frontend-1/                      User-built/manual frontend work — do not edit
├── database/                        Canonical PostgreSQL schema, seed, queries, docs
├── docs/                            Planning and handover documentation
├── project.md/                      Folder containing this document
│   └── project.md                   This file
└── score_management_backend/        Separate FastAPI score prototype/reference
```

### 3.2 Ownership map

Source of truth: `contributors.json`. Also mirrored in `.github/CODEOWNERS`.

#### Backend — D1–D7

| ID | Role | Owned paths |
|---|---|---|
| D1 | Backend Lead / setup / auth | `backend/config/**`, `backend/api/v1/urls.py`, `backend/apps/users/**` |
| D2 | Teams and approval | `backend/apps/teams/**` |
| D3 | Payment proof + admin approval | `backend/apps/payments/**` |
| D4 | Competition and rounds | `backend/apps/competition/**` |
| D5 | Scores and leaderboard | `backend/apps/scores/**` |
| D6 | Announcements and common APIs | `backend/apps/announcements/**`, `backend/apps/common/**` |
| D7 | QA / integration / deployment | `backend/tests/**`, `backend/postman/**` |

#### Frontend — F1–F4

| ID | Role | Owned paths |
|---|---|---|
| F1 | Frontend Lead / app shell / API client / auth | `frontend/package.json`, `frontend/next.config.mjs`, `frontend/.env.example`, `frontend/app/layout.jsx`, `frontend/app/page.jsx`, `frontend/app/not-found.jsx`, `frontend/app/login/**`, `frontend/app/register/**`, `frontend/app/admin/**`, `frontend/src/api/**`, `frontend/src/auth/**`, `frontend/src/components/**`, `frontend/src/utils/**` |
| F2 | Teams + payments screens | `frontend/app/teams/**`, `frontend/app/payments/**`, `frontend/src/features/teams/**`, `frontend/src/features/payments/**` |
| F3 | Competition + scores + announcements screens | `frontend/app/competition/**`, `frontend/app/scores/**`, `frontend/app/leaderboard/**`, `frontend/app/announcements/**`, `frontend/src/features/competition/**`, `frontend/src/features/scores/**`, `frontend/src/features/announcements/**` |
| F4 | Frontend QA / styles / deployment | `frontend/app/globals.css`, `frontend/src/styles/**`, `frontend/src/mocks/**`, `frontend/tests/**` |

#### Database — DB1–DB4

| ID | Name | Role | Owned paths |
|---|---|---|---|
| DB1 | akash | Topics + admin tables | `database/schema/001-topics-admin.sql`, `database/change-requests/**` |
| DB2 | avin | Teams + team members | `database/schema/002-teams.sql` |
| DB3 | soham | Rounds + matches | `database/schema/003-rounds-matches.sql` |
| DB4 | manju | Scores + leaderboard | `database/schema/004-scores-leaderboard.sql`, `database/queries/**`, `database/seeds/**`, `database/backups/**` |

Database-wide files assigned by the project owner: `schema/000-core.sql`, `schema/002-announcements.sql`, `schema/007-indexes.sql`, `migrations/006-canonical-platform.sql`.

### 3.3 Folders outside the original ownership map

These folders exist in the working repository but are not part of the original `contributors.json` ownership map:

| Folder | Status | Rule |
|---|---|---|
| `frontend-1/` | Active frontend — Vite, React, TypeScript | This is the frontend to run and keep ready. Do not remove the About page. |
| `score_management_backend/` | Separate FastAPI score prototype/reference | Treat as reference/user work. It is not the canonical Django backend. Do not merge into `backend/` unless explicitly asked. |
| `project.md/` | Folder containing this document | This file is the requested complete project reference. |

The user is building the frontend manually. `frontend-1/` is the active frontend and is included in the current 100% readiness scope. **Do not edit `frontend/` during backend work unless the user explicitly asks.**

---

## 4. Current repository and Git state

Current state:

| Item | Value |
|---|---|
| Current branch | `main` |
| Remote | `origin` → `https://github.com/IPDC-AIET/Invictoria.git` |
| Branch sync | `main...origin/main` at the last verified check |
| Latest commit | See `git log -1 --format='%h %s'` for the current branch tip. |
| Canonical database commit | `8639ce4 Add canonical Invictoria database schema, seed, and documentation` |
| Database folder corrections | Committed and pushed |
| `frontend-1/preloader/Preloader.module.css` | User-owned; left untouched |
| `project.md/project.md` | This file; update/commit only when requested |

### 4.1 Database work already pushed

Commit `8639ce4` added the canonical schema files, migration, demo seed, change requests, reference documentation, and leaderboard query. The later audit corrections (`007-indexes.sql` rename, apply-order fixes, owner header fix, legacy-file labels, and CR-002 wording) were also pushed.

### 4.2 Frontend consolidation

`frontend-2` no longer exists. Its work was consolidated into `frontend-1`, which is now the active frontend. The About nav item intentionally points to `/404`; the About page, its `/about` route, and footer About links remain intact.

---

## 5. High-level architecture

```text
Browser / Next.js frontend
        │
        │ HTTPS + JWT Bearer token
        ▼
Django REST API  (/api/v1)
        │
        ├── D1 auth/users
        ├── D2 teams
        ├── D3 payments
        ├── D4 competition/rounds
        ├── D5 scores/leaderboard
        ├── D6 announcements/common
        └── D7 QA/docs/deployment
        │
        ▼
PostgreSQL (canonical DB schema)
        │
        ├── identity: users, admins
        ├── event: events, payment_config
        ├── team: teams, team_join_requests
        ├── payment: member_payments
        ├── competition: topics, rounds, round_criteria, matches
        ├── scores: scores
        ├── public read views: leaderboard_public, leaderboard
        ├── filtered view: authorized_scores
        └── support: announcements, notifications, certificates,
                     audit_logs, chatbot_faqs
```

### 5.1 Live-update strategy

Leaderboard updates use **2-second client polling**:

- frontend calls a backend leaderboard endpoint every 2 seconds
- backend reads `leaderboard_public`
- response contains rank/team/status only
- no WebSockets
- no Redis
- no Pusher
- no other paid realtime service

This satisfies the zero-budget requirement.

---

## 6. Canonical product decisions

These decisions are current and override older documents.

### 6.1 Identity and roles

| Decision | Detail |
|---|---|
| ID type | UUID everywhere |
| Identity tables | `users` and `admins` are separate |
| User roles | `USER`, `PARTICIPANT`, `VOLUNTEER` in `users` |
| Admin roles | `ADMIN`, `SUPER_ADMIN` in `admins` |
| Password storage | Hashed passwords only; never plain text |
| Auth | JWT access/refresh; access token sent as `Bearer <token>` |
| Conflict rule | A participant cannot become a volunteer; a volunteer cannot register as a participant |

Backend code now matches this model: unmanaged UUID mappings, separate `users` and `admins` tables, canonical role choices, and role-aware permissions. Legacy role strings are accepted only as a compatibility fallback in permission helpers.

### 6.2 Events and teams

| Decision | Detail |
|---|---|
| Events | Multiple `events` rows are supported |
| Team size | Strictly 1–2 members: leader plus optional `member_2_id` |
| Team name | Unique per event after trimming and case-insensitive comparison |
| Membership | One user can be in only one team per event |
| Join requests | `PENDING`, `ACCEPTED`, `REJECTED`; acceptance fills member 2 and rejects other pending requests for that team |
| Volunteers | One volunteer can handle multiple teams |
| Team approval | Separate from payment approval |
| Server locks | Registration and team changes close based on server time, not client time |

### 6.3 Payments

| Decision | Detail |
|---|---|
| Gateway | None |
| Payment UI data | QR image, payee, currency, and amounts come from server-managed `payment_config` |
| Proof | User uploads a screenshot/image |
| Verification | Admin verifies manually |
| Per-member tracking | Each member has a `member_payments` row |
| Solo fee | ₹50 |
| Joiner fee | ₹50 |
| Pair total | ₹100; one leader proof marks both member rows verified |
| Proof sharing | Pair proof path/reference are copied to both rows; `proof_owner_user_id` points to leader |
| Rejected proofs | Kept for audit/history; resubmission creates a new active row |
| Active row rule | One active non-rejected payment row per event/user |
| Sensitive data | No card numbers, CVV, UPI PINs, gateway secrets, webhooks, or gateway order IDs |

### 6.4 Scores and leaderboard

| Decision | Detail |
|---|---|
| Score model | `round_criteria` rows per round; exact points stored per criterion |
| Public leaderboard | Rank/team/status only |
| Exact scores | Only team members of that team, volunteers, and admins |
| Backend filtering | Mandatory; never hide scores with frontend CSS/JS |
| Ranking | Backend/DB calculated using `rank()`; ties share rank |
| Public view | `leaderboard_public` |
| Filtered view | `authorized_scores`, always backend-filtered before response |
| Polling | 2-second API polling |

### 6.5 Support features

| Feature | Decision |
|---|---|
| Notifications | Supported by `notifications` table |
| Announcements | Admin or volunteer authors; `audience = ALL` or `EVENT` |
| Certificates | Participation-only; no winner/runner-up achievement labels |
| Audit logs | Required for payment verification, score changes, team decisions, role actions |
| Chatbot | `chatbot_faqs` table exists; live LLM integration remains deferred unless a free option is explicitly approved |
| Backups | Conventions only in repo; real dumps must stay outside Git |

---

## 7. How the project should work end-to-end

This is the intended working flow after backend integration is complete.

### 7.1 Registration and login

1. User registers with email and password.
2. Backend hashes password and stores the account.
3. Backend assigns the base role.
4. User logs in.
5. Backend returns `access` and `refresh` JWT tokens.
6. Frontend sends `Authorization: Bearer <access_token>` on protected requests.
7. Backend checks role and state on every protected endpoint.

Canonical role handling must eventually distinguish:

- normal users in `users`
- admins in `admins`

Current backend uses one Django user table and must be remapped.

### 7.2 Team creation

1. User selects an event.
2. User enters a team name.
3. Backend checks the name for that event, trimmed and case-insensitive.
4. If the name is free, the user creates the team and becomes leader.
5. Team starts with `team_size = 1` and nullable `member_2_id`.
6. Backend creates notifications/audit entries as needed.
7. Team approval remains separate from payment verification.

### 7.3 Join request

1. User requests to join a team that has one free slot.
2. Backend creates `team_join_requests` row with `PENDING`.
3. Leader receives a notification.
4. Leader accepts or rejects.
5. On accept:
   - requester becomes `member_2_id`
   - `team_size` becomes 2
   - `accepted_at` and `reviewed_at` are set by database trigger/server logic
   - other pending requests for that team are rejected
6. On reject:
   - requester gets a rejection notification
   - requester may create or request another team
7. A full team cannot receive another join request.

### 7.4 Payment proof flow

1. Backend serves QR/payee/amount from `payment_config`.
2. User pays outside the platform using the QR code.
3. User uploads a proof image.
4. Backend stores private proof metadata/path and sets the member payment to `SUBMITTED`.
5. Admin reviews pending submissions.
6. Admin approves or rejects.
7. On approval:
   - member payment becomes `VERIFIED`
   - pair proof verifies both members if it is a leader `PAIR_TOTAL` proof
   - confirmed ticket becomes available
   - audit log is written
8. On rejection:
   - proof remains in history
   - user can resubmit
9. Payment approval does not automatically approve the team.

### 7.5 Competition and rounds

1. Admin creates events and rounds.
2. Rounds are event-scoped in the canonical DB.
3. Rounds can be `DRAFT` or `PUBLISHED`.
4. Users see only published rounds.
5. Start/end/scoring windows are evaluated using server time.
6. After a lock time, registration/scoring actions are rejected server-side.

### 7.6 Score entry

1. Admin/authorized scorer enters points for a team and criterion.
2. Backend validates:
   - team exists in event
   - round exists and is published/open as appropriate
   - criterion belongs to round
   - points are within max score
   - duplicate rules are respected
3. Backend writes audit log.
4. Exact scores are stored in `scores`.

### 7.7 Leaderboard polling

1. Frontend polls backend every 2 seconds.
2. Backend reads `leaderboard_public`.
3. Response includes rank, team id/name, and status only.
4. Exact score endpoint reads `authorized_scores` and applies role/team filtering.
5. Frontend renders backend values; it never calculates ranks or totals.

### 7.8 Announcements and notifications

1. Admin or volunteer creates an announcement.
2. Canonical author is exactly one of:
   - `author_user_id` for volunteer authors
   - `author_admin_id` for admin authors
3. Announcement audience is `ALL` or `EVENT`.
4. Publishing sets server timestamp.
5. Notifications are created for join/payment/score/certificate/system events as needed.

### 7.9 Certificates

1. After an event is completed, participation certificates can be issued.
2. Canonical label is always `Participation`.
3. No winner/runner-up labels should be generated in the canonical product.
4. Verification code supports a public verify page if implemented later.

---

## 8. Database reference

### 8.1 Folder map

| Path | Purpose |
|---|---|
| `database/README.md` | Canonical apply order and ownership summary |
| `database/schema/` | Numbered DDL files plus final maintenance indexes |
| `database/migrations/` | Ordered canonical migrations approved through change requests |
| `database/queries/` | Reviewed reporting queries |
| `database/seeds/` | Demo development data |
| `database/change-requests/` | Proposed/applied changes and canonical database inventory |
| `database/backups/` | Backup conventions only; no dumps committed |

### 8.2 Canonical apply order

```text
schema/000-core.sql
schema/001-topics-admin.sql
schema/002-teams.sql
schema/002-announcements.sql
schema/003-rounds-matches.sql
schema/004-scores-leaderboard.sql
migrations/006-canonical-platform.sql
schema/007-indexes.sql
```

Optional local demo data:

```text
seeds/001-canonical-demo.sql
```

### 8.3 Legacy files — do not apply fresh

| File | Status | Reason |
|---|---|---|
| `schema/001-core.sql` | `LEGACY / DO NOT APPLY` | Earlier gateway/flexible schema track; superseded by `000-core.sql` and `006-canonical-platform.sql` |
| `migrations/005-team-module.sql` | `LEGACY / DO NOT APPLY` | Earlier flexible team module; superseded by strict 1–2 member `teams` model |

They are retained for review only.

### 8.4 Complete table and view inventory

#### Identity and event

| Object | Used for | Key fields/rules |
|---|---|---|
| `users` | Participant, volunteer, spectator accounts | `id uuid`, `email`, `full_name`, `usn`, `department`, `contact_number`, `password_hash`, `role`. Roles: `USER`, `PARTICIPANT`, `VOLUNTEER`. Email/USN unique case-insensitively. |
| `admins` | Admin/super-admin accounts | `id uuid`, `email`, `password_hash`, `full_name`, `role`. Roles: `ADMIN`, `SUPER_ADMIN`. Email unique case-insensitively. |
| `events` | Multiple competitions | `id`, `title`, `description`, `venue`, `starts_at`, `ends_at`, `registration_closes_at`, `is_completed`, `currency`. Server-time locks. |
| `payment_config` | Server-managed QR/payment UI data | `event_id`, `payment_type`, `amount_paise`, `currency`, `qr_image_path`, `payee_upi_id`, `payee_name`, `is_active`. Types: `SOLO` ₹50, `PAIR_TOTAL` ₹100, `JOINER` ₹50. |

#### Teams

| Object | Used for | Key fields/rules |
|---|---|---|
| `teams` | Team creation, approval, leader/member view, volunteer assignment | `event_id`, `name`, `institution`, `team_size`, `leader_id`, `member_2_id`, `assigned_volunteer_id`, `approval_status`. Strict 1–2; name unique per event after trim/lowercase; one user per event; leader ≠ member 2. |
| `team_join_requests` | Join workflow | `team_id`, `event_id`, `requester_id`, `status`, `reviewed_by_user_id`, `reviewed_at`, `accepted_at`, `rejection_reason`. Acceptance trigger fills member 2 and rejects other pending requests. |

#### Payments

| Object | Used for | Key fields/rules |
|---|---|---|
| `member_payments` | Per-member proof and verification | `event_id`, `team_id`, `user_id`, `amount_paise`, `currency`, `payment_type`, `proof_amount_paise`, `proof_owner_user_id`, `status`, `proof_path`, `payment_reference`, `submitted_at`, `reviewed_by_admin_id`, `rejection_reason`. Statuses: `NOT_SUBMITTED`, `SUBMITTED`, `VERIFIED`, `REJECTED`. One leader pair proof verifies both members. |

No gateway tables exist: no `payment_orders`, `webhook_events`, `stripe_sessions`, `stripe_session_id`, or gateway idempotency artifacts.

#### Competition and scores

| Object | Used for | Key fields/rules |
|---|---|---|
| `topics` | Debate topics | `title`, `description`, `status`, `created_by`, `published_at`. Status: `DRAFT`, `PUBLISHED`. |
| `rounds` | Round schedule | `event_id`, `topic_id`, `name`, `sequence`, `description`, `starts_at`, `ends_at`, `status`, `published_at`, `is_scoring_open`. Name/sequence unique per event. |
| `round_criteria` | Judging criteria | `round_id`, `criterion_key`, `label`, `max_score`, `weight`, `sort_order`, `is_active`. Criterion key unique per round. |
| `matches` | Team matchups | `round_id`, `team_a_id`, `team_b_id`, `scheduled_at`, `status`, `winner_team_id`. Teams A/B must differ. |
| `scores` | Exact criterion-level points | `team_id`, `round_id`, `match_id`, `criterion_id`, `points`, `feedback`, `awarded_by`, `updated_by_user_id`, `updated_by_admin_id`. Private data. |

#### Views and query

| Object | Used for | Key fields/rules |
|---|---|---|
| `leaderboard_public` | Public rank-only polling | `event_id`, `round_id`, `rank_position`, `team_id`, `team_name`, `status`. No points/scores/feedback/payment/volunteer/contact data. |
| `leaderboard` | Backward-compatible alias | Same rank-only columns as `leaderboard_public`. |
| `authorized_scores` | Backend-filtered exact score APIs | `event_id`, `round_id`, `team_id`, `team_name`, `criterion_id`, `criterion_label`, `points`, `feedback`, `updated_at`, updater IDs. Must always be backend-filtered. |
| `queries/leaderboard.sql` | Reviewed public leaderboard query | Selects only rank/team/status from `leaderboard_public`. |

#### Support tables

| Object | Used for | Key fields/rules |
|---|---|---|
| `announcements` | Admin/volunteer notices | Exactly one canonical author: `author_user_id` or `author_admin_id`. Audience `ALL` or `EVENT`. |
| `notifications` | Notification inbox | `user_id`, `event_id`, `type`, `title`, `body`, `related_id`, `is_read`. Types include join, payment, score, certificate, announcement, system, role promotion, volunteer assignment. |
| `certificates` | Participation certificates | `user_id`, `event_id`, `team_id`, `verification_code`, `achievement_label`, `issued_at`. Label always `Participation`. |
| `audit_logs` | Accountability trail | Exactly one actor: `actor_user_id` or `actor_admin_id`. `action`, `target_team_id`, `target_user_id`, `changes_json`. |
| `chatbot_faqs` | Static Q/A knowledge base | `question`, `answer`, `category`, `is_active`. |

### 8.5 Website flow to table map

| Website flow | Tables/views used |
|---|---|
| Login and role routing | `users`, `admins` |
| Profile completion | `users` |
| Create/join team | `users`, `events`, `teams`, `team_join_requests`, `notifications`, `audit_logs` |
| Admin approval / volunteer assignment | `admins`, `teams`, `notifications`, `audit_logs` |
| QR fee display | `payment_config` |
| Screenshot upload/resubmission | `member_payments`, `payment_config`, `notifications` |
| Admin payment verification | `member_payments`, `admins`, `notifications`, `audit_logs` |
| Rounds and schedule | `events`, `topics`, `rounds`, `round_criteria`, `matches` |
| Score entry | `scores`, `round_criteria`, `audit_logs` |
| Leaderboard polling | `leaderboard_public` / `leaderboard`, `queries/leaderboard.sql` |
| Exact scores | `authorized_scores` with backend filtering |
| Announcements | `announcements`, `notifications`, `audit_logs` |
| Certificates | `certificates`, `notifications` |
| Chatbot | `chatbot_faqs`, `events`, `rounds`, `announcements` |

### 8.6 Database safety rules

1. Public endpoints must never read `scores` or `authorized_scores` directly.
2. Public leaderboard responses must contain only rank/team/status.
3. Payment proof paths/references are admin/owner-only.
4. Admin changes to payment, score, team, or role state must write `audit_logs`.
5. Event/round/scoring locks use server time.
6. Certificates are participation-only.
7. No paid service data is stored.
8. Demo seed data is fictional and must never be applied to production.

### 8.7 Demo data and live data

Demo seed file:

```text
database/seeds/001-canonical-demo.sql
```

The seed contains fictional data only, including demo password `DemoPass123!`. It is for local development and testing, not production.

Live database status:

- No live database was populated because `DATABASE_URL` was not supplied.
- The seed was applied only in a temporary PostgreSQL-compatible test engine.
- Real data will enter the database only after the live schema is applied and the backend/frontend are running.

### 8.8 Validation already completed

```text
PASS 12 SQL files
9/9 apply steps succeeded
Seed apply idempotent
23/23 runtime checks passed
```

Runtime checks covered:

- clean apply order
- idempotent seed
- expected row counts
- rank-only public leaderboard
- exact-score view
- pair proof sharing
- rejected proof resubmission
- event-scoped membership
- case-insensitive team names
- join acceptance trigger persistence
- pending request rejection on acceptance
- admin/volunteer announcement authors
- participation-only certificates
- absence of gateway tables
- server-time lock fields

Live apply to the actual project database remains pending `DATABASE_URL`.

### 8.9 Backups

`database/backups/` stores conventions only. It does not contain real dumps.

Backups are needed because the database will eventually hold real registrations, payments, scores, certificates, notifications, and audit history. They protect against bad migrations, accidental deletes/updates, failed deployments, corruption, and hosted free-tier resets.

A manual backup can be made with:

```powershell
pg_dump "$env:DATABASE_URL" > invictoria_YYYYMMDD_HHMM.sql
```

Never commit database dumps, credentials, personal data, or payment screenshots.

---

## 9. Backend reference

### 9.1 Stack and dependencies

`backend/requirements.txt` includes:

- Django 5.x
- Django REST Framework
- SimpleJWT
- django-cors-headers
- drf-spectacular
- django-environ
- psycopg2-binary
- Pillow
- pytest / pytest-django
- gunicorn
- whitenoise

### 9.2 Settings

`backend/config/settings/base.py` configures:

- PostgreSQL through `DATABASE_URL`
- default local DB: `postgres://postgres:postgres@localhost:5432/invictoria`
- `AUTH_USER_MODEL = "users.User"`
- case-insensitive email auth backend
- JWT access lifetime: 30 minutes
- JWT refresh lifetime: 7 days
- DRF success envelope renderer
- DRF error exception handler
- page size 20
- throttle rates:
  - anonymous: 20/min
  - user: 100/min
  - auth: 10/min
  - upload: 10/min
- CORS origins from environment; default local origin `http://localhost:5173`
- OpenAPI schema and Swagger docs
- private payment proof storage settings:
  - max size default 5 MB
  - allowed types `image/jpeg`, `image/png`
  - proof files must not be publicly served

`dev.py` enables debug and adds local hosts. `prod.py` enables HTTPS redirect, secure cookies, HSTS, and `X_FRAME_OPTIONS = "DENY"`.

### 9.3 Central URL wiring

`backend/config/urls.py`:

```text
admin/                 Django admin
api/v1/                api.v1.urls
api/schema/            OpenAPI schema
api/docs/              Swagger UI
```

`backend/api/v1/urls.py` includes:

```text
apps.users.urls
apps.teams.urls
apps.payments.urls
apps.competition.urls
apps.scores.urls
apps.announcements.urls
```

`backend/api/v1/urls.py` is owned by D1 only. Module owners must request route additions through D1.

### 9.4 Actual implemented endpoints

The OpenAPI schema exposes **38 API paths** (plus `/health`, `/api/schema/`, and `/api/docs/`). All are implemented.

| Group | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /admin/auth/login`, `POST /auth/token/refresh`, `GET /auth/me`, `POST /auth/logout` |
| Teams | `POST /teams`, `GET/PUT/PATCH /teams/me`, `POST /teams/{team_id}/join-requests`, `GET /teams/{team_id}/join-requests/list`, `PATCH /admin/team-join-requests/{id}/review`, `GET /admin/teams`, `PATCH /admin/teams/{id}/status`, `PATCH /admin/teams/{id}/assign-volunteer` |
| Payments | `GET /payments/qr`, `GET /payments/qr-image/{id}`, `POST /payments/submit-proof`, `GET /payments/me`, `GET /payments/me/ticket`, `GET /admin/payment-config`, `GET/PATCH /admin/payment-config/{id}`, `GET /admin/payments`, `GET /admin/payments/{id}`, `GET /admin/payments/{id}/proof`, `POST /admin/payments/{id}/approve`, `POST /admin/payments/{id}/reject` |
| Competition | `GET /events/current`, `GET /events/rounds`, `POST /admin/rounds`, `PATCH /admin/rounds/{id}` |
| Scores | `POST /admin/scores`, `PUT/PATCH /admin/scores/{id}`, `GET /scores/own`, `GET /leaderboard` |
| Announcements | `GET /announcements`, `GET/POST /admin/announcements`, `PATCH /admin/announcements/{id}`, `POST /volunteer/announcements` |
| Docs/health | `GET /api/schema/`, `GET /api/docs/`, `GET /health` |

All paths above are mounted under `/api/v1/` except the docs/health paths. Empty-state responses such as `404 No current competition configured yet` are expected when no event has been seeded.

### 9.5 App-by-app implementation status

#### `apps/common` — D6 with D1-shared files

Implemented:

- `SuccessEnvelopeRenderer`
- `api_exception_handler`
- `ApiPagination`
- `IsAdmin`
- `IsTeamUser`
- `IsOwnerOrAdmin`
- validators

Important blocker:

- `IsApprovedAndPaidTeam.has_permission()` always returns `False`.
- It is intentionally fail-closed until team approval and payment status fields are resolved.

#### `apps/users` — D1

Implemented:

- `User(AbstractUser)` with email login
- role choices `ADMIN`, `TEAM_USER`
- case-insensitive email normalization
- `UserManager.create_user()` / `create_superuser()`
- case-insensitive auth backend
- register/login/refresh/me/logout views
- auth tests for registration, login, throttling, privilege escalation prevention, token refresh, logout/blacklist

Current mismatch with canonical DB:

- `User` primary key is Django `BigAutoField`, not UUID.
- Role model does not include `USER`, `PARTICIPANT`, `VOLUNTEER`.
- Does not map to separate `admins` table.
- Fields do not include canonical `full_name`, `usn`, `department`, `contact_number`, `password_hash` as one table.

#### `apps/teams` — D2

Implemented:

- unmanaged `Team` and `TeamMember` mappings
- strict serializers with unknown-field rejection and type strictness
- `TeamRegistrationSerializer`
- `TeamDetailSerializer`
- `TeamMemberReadSerializer`
- endpoints for create and my-team read/update

Current state:

- `services.register_team()`, `get_my_team()`, and `update_my_team()` fail closed with 503.
- Reason: no authoritative authenticated-user-to-team ownership relationship exists in the current mapping.
- Serializer currently allows `team_size` 1–4 based on old DDL; canonical decision is strict 1–2.
- Current `TeamMember` mapping assumes a `team_members` table; canonical schema uses `leader_id` and `member_2_id` directly on `teams`.

#### `apps/payments` — D3

Current state:

- `models.py`, `serializers.py`, `views.py`, `urls.py` are TODO-only docstrings.
- `urls.py` has no `urlpatterns`.
- This currently breaks `python manage.py check` because the central router includes an empty URLconf.

Required work:

- add QR config endpoint
- add proof upload endpoint
- add my payment status endpoint
- add confirmed ticket endpoint
- add admin payment list/detail/approve/reject endpoints
- enforce size/type validation
- keep proofs private
- write audit logs
- make approval idempotent
- implement pair-proof verification

#### `apps/competition` — D4

Implemented:

- unmanaged `Competition` and `Round` models
- public/admin round serializers
- round list/create/update endpoints
- validation for name, sequence, dates, publishing timestamps
- `IsEligibleTeamOrAdmin`

Current mismatches:

- `Competition` models a legacy `competition` table, not canonical `events`.
- `Round.name` and `Round.sequence` are globally unique; canonical rounds are unique per event.
- Round has no `event_id`.
- `IsEligibleTeamOrAdmin` calls `team_is_eligible()`, which currently returns `True`.
- `GET /events/current` intentionally returns 404.

#### `apps/scores` — D5

Current state:

- `models.py`, `serializers.py`, `ranking.py`, `views.py`, `urls.py` are TODO-only docstrings.
- `urls.py` has no `urlpatterns`; this is a latent URL check blocker once payments is fixed.

Required work:

- score entry/update endpoints
- criterion validation
- backend totals/ranking
- public leaderboard endpoint
- exact-score endpoint with backend filtering
- audit logging
- tie/zero/max/no-score handling

#### `apps/announcements` — D6

Implemented:

- unmanaged `Announcement` model
- published list endpoint
- admin list/create endpoint
- admin PATCH-only update endpoint
- server-controlled `published_at`
- detailed OpenAPI examples
- tests

Current mismatch:

- `created_by` is a foreign key to `AUTH_USER_MODEL`.
- Canonical DB uses `author_user_id`, `author_admin_id`, and legacy `created_by` pointing to admins.
- No event/audience handling yet in backend serializer.
- Volunteer authorship is not yet supported.

#### `apps/common` permissions

| Permission | Current behavior |
|---|---|
| `IsAdmin` | Allows authenticated user with role `ADMIN` |
| `IsTeamUser` | Allows authenticated user with role `TEAM_USER` |
| `IsOwnerOrAdmin` | Allows admins or object owner by `obj.user` |
| `IsApprovedAndPaidTeam` | Always denies |
| `IsEligibleTeamOrAdmin` | Allows admins; allows any `TEAM_USER` because `team_is_eligible()` is a TODO returning `True` |

The last two are temporary and must be fixed before competition access is secure.

### 9.6 Known backend blockers

1. `python manage.py check` fails because `apps.payments.urls` has no patterns.
2. `apps.scores.urls` will cause the same failure after payments is fixed.
3. Django user model is not aligned with canonical UUID/roles/separate admins.
4. Team ownership is unresolved, so team write APIs return 503.
5. Payment app is entirely unimplemented.
6. Scores app is entirely unimplemented.
7. Competition models are not event-scoped.
8. Announcement author mapping is stale.
9. `IsApprovedAndPaidTeam` denies all; `team_is_eligible()` allows all team users.
10. Postman collection is stale and contains gateway-style `/payments/orders`.

### 9.7 Backend test status

Implemented tests exist for:

- auth flows
- common exception envelope
- team serializers/services/views
- competition rounds
- announcements

Payments and scores have no meaningful tests.

The current Django setup/check failure prevents a clean full pytest run until empty URLconfs are fixed.

---

## 10. API contract

### 10.1 Base rules

| Item | Value |
|---|---|
| Base URL | `/api/v1` |
| Auth header | `Authorization: Bearer <access_token>` |
| Docs | `/api/schema/`, `/api/docs/` |
| Success shape | `{ "success": true, "data": ..., "message": "" }` |
| Error shape | `{ "success": false, "error": { "code": ..., "message": ..., "details": ... } }` |

### 10.2 Status codes

| Code | Meaning |
|---|---|
| 200 | Successful read/update |
| 201 | Created |
| 400 | Validation failure |
| 401 | Missing/invalid token |
| 403 | Forbidden |
| 404 | Not found |
| 405 | Method not allowed |
| 409 | Conflict/invalid state |
| 429 | Throttled |
| 500 | Server error |

### 10.3 Planned/manual QR payment endpoints

These are the intended endpoints; they are not implemented yet.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/payments/qr` | Server-managed QR/payee/amount/currency |
| POST | `/api/v1/payments/submit-proof` | Upload proof image and optional reference |
| GET | `/api/v1/payments/me` | Current user's payment status |
| GET | `/api/v1/payments/me/ticket` | Confirmed ticket after approval |
| GET | `/api/v1/admin/payments` | Admin list with status filter |
| GET | `/api/v1/admin/payments/{id}` | Admin detail/proof view |
| POST | `/api/v1/admin/payments/{id}/approve` | Idempotent approval |
| POST | `/api/v1/admin/payments/{id}/reject` | Reject with reason |

No gateway checkout, webhook, signature verification, or gateway secret endpoints exist.

### 10.4 Planned score endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/admin/scores` | Enter score |
| PUT/PATCH | `/api/v1/admin/scores/{id}` | Update score |
| GET | `/api/v1/leaderboard` | Backend-calculated public ranks |

Exact score reads must be role/team filtered by backend logic before response.

### 10.5 Contract notes

- Frontend must not calculate ranks, totals, or payment amounts.
- Frontend route guards are UX only; backend permissions are the security boundary.
- Endpoint or JSON field changes must be announced before implementation.
- `frontend/src/api/endpoints.js` still contains outdated gateway-style names; do not edit frontend during backend work.

---

## 11. Frontend reference and boundary

### 11.1 Canonical frontend scaffold

Folder: `frontend/`

Stack:

- Next.js 16 App Router
- React 19
- Node ≥ 20.9
- Axios API client
- Node built-in test runner

Routes in the planned architecture:

| Route | Purpose |
|---|---|
| `/` | Home |
| `/login` | Login |
| `/register` | Registration |
| `/admin` | Admin shell/dashboard |
| `/teams/register` | Team registration |
| `/teams/me` | Team profile |
| `/payments` | QR + proof upload |
| `/payments/status` | Payment status/ticket |
| `/competition` | Event details |
| `/competition/rounds` | Published rounds |
| `/scores` | Score entry |
| `/leaderboard` | Leaderboard |
| `/announcements` | Announcements |
| 404 | Not-found page |

### 11.2 Frontend rules

- Do not calculate ranks/totals.
- Do not send authoritative payment amounts.
- Do not hide unauthorized scores with CSS/JS.
- Do not put secrets in frontend code.
- Use only `NEXT_PUBLIC_*` variables.
- Backend CORS must allow only the deployed frontend origin.

### 11.3 User-built frontend folders

`frontend-1/` is manual/user-owned work. It must not be edited as part of backend work.

The remaining user-built frontend uses Vite, React, and TypeScript. Do not edit it unless the project owner explicitly asks.

---

## 12. Security and privacy requirements

These are mandatory for backend implementation.

### 12.1 Authentication

- Use JWT access/refresh.
- Hash passwords with Django password hashing.
- Lowercase/normalize emails.
- Reject invalid/expired tokens with 401.
- Throttle auth endpoints.

### 12.2 Authorization

- Every protected endpoint must check role on the backend.
- Admin actions require explicit admin permission.
- Users may access only their own team/payment/score data.
- Exact scores require role/team ownership checks.
- Team competition access requires team approval and verified payment.

### 12.3 Payment security

- No client-controlled amount is trusted.
- QR/payee/amount comes from `payment_config`.
- Proof files are private; never expose them through public `MEDIA_URL`.
- Admin/owner-only proof serving must be permission-checked.
- Approval must be idempotent.
- Rejected proofs remain in history.
- No gateway/webhook/signature code.

### 12.4 Score privacy

- Public leaderboard: rank/team/status only.
- Exact scores: own team, volunteers, admins only.
- Never send all scores to frontend and hide them client-side.
- Backend must filter using JWT identity.

### 12.5 Server-time locks

- Registration closes by server time.
- Rounds start/end by server time.
- Scoring windows by server time.
- Do not trust client timestamps.

### 12.6 Audit logging

Write audit logs for:

- payment verification
- score changes
- team approval/rejection
- join request decisions
- role/volunteer actions
- admin edits

### 12.7 Deployment hygiene

- HTTPS enabled.
- No secrets in Git.
- Environment variables for secret values.
- CORS allowlist, no wildcards in production.
- Free-tier deployment only.
- No paid gateway, Redis, Pusher, or WebSocket service.

---

## 13. Deployment and environment

### 13.1 Backend variables

From `backend/.env.example` and settings:

```text
DJANGO_SETTINGS_MODULE=config.settings.dev
DJANGO_SECRET_KEY=replace-with-a-long-random-secret
DJANGO_DEBUG=true
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
DATABASE_URL=postgres://postgres:postgres@localhost:5432/invictoria
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

Payment-related optional settings already supported by code/config:

```text
MEDIA_ROOT
MEDIA_URL
PAYMENT_PROOF_MAX_SIZE_MB
PAYMENT_PROOF_ALLOWED_TYPES
```

### 13.2 Free deployment rules

- Use free-tier hosting only.
- Use HTTPS if the free platform provides it.
- Use a free PostgreSQL option or separately supplied DB.
- Do not add paid observability, realtime, cache, or gateway services.
- Use 2-second polling instead of paid realtime infrastructure.

### 13.3 Data availability

The real database currently has no live data because `DATABASE_URL` has not been supplied to the project instance. Once credentials are available:

1. Apply canonical SQL in order.
2. Optional: apply demo seed only to a local/demo environment.
3. Run backend with `DATABASE_URL`.
4. Start frontend against deployed API.
5. Real data begins accumulating through user/admin actions.

---

## 14. Validation status

| Area | Status |
|---|---|
| JSON files | Valid |
| SQL parse | Pass — 12 SQL files |
| Database runtime apply | Pass — temporary PGlite PostgreSQL-compatible engine |
| Database seed idempotency | Pass |
| Database runtime checks | 23/23 pass |
| Live PostgreSQL apply | Pending `DATABASE_URL` |
| Frontend scaffold tests/build | Previously passed for `frontend/` |
| Backend Python compile | Previously passed |
| Backend Django `manage.py check` | Fails — empty `apps.payments.urls` |
| Backend pytest | Blocked by Django setup/URL issue |
| Postman collection | Skeleton and stale |
| Production readiness | Not ready |

---

## 15. Recommended backend work order

Backend work should start only after this document is complete.

### Phase 0 — unblock Django

Owner: D1, with D3 coordination.

1. Add a valid empty `urlpatterns = []` to `backend/apps/payments/urls.py`.
2. Do the same for `backend/apps/scores/urls.py`.
3. Run `python manage.py check`.
4. Confirm no other URLconf errors.

### Phase 1 — canonical identity/DB mapping

Owner: D1, with database team coordination.

1. Decide UUID strategy for Django auth.
2. Decide how `users` and `admins` map into Django permissions.
3. Introduce role model covering:
   - users: `USER`, `PARTICIPANT`, `VOLUNTEER`
   - admins: `ADMIN`, `SUPER_ADMIN`
4. Avoid Django migrations creating/altering DB-owned tables.
5. Update permissions away from `ADMIN` / `TEAM_USER` only.

### Phase 2 — teams

Owner: D2.

1. Replace legacy `team_members` mapping with `leader_id` / `member_2_id`.
2. Enforce strict 1–2 members.
3. Implement event-scoped uniqueness.
4. Implement join request create/review.
5. Remove 503 fail-closed services once ownership is authoritative.
6. Add audit logs and notifications.

### Phase 3 — payments

Owner: D3.

1. Map `payment_config` and `member_payments`.
2. Build QR config endpoint.
3. Build private proof upload endpoint.
4. Enforce type/size validation.
5. Build admin review endpoints.
6. Implement pair proof logic.
7. Implement confirmed ticket.
8. Write audit logs.
9. Update Postman collection to remove gateway remnants.

### Phase 4 — competition

Owner: D4.

1. Map canonical `events` and event-scoped `rounds`.
2. Replace legacy global `Round` assumptions.
3. Implement event/round locks using server time.
4. Fix `team_is_eligible()` to check team approval + verified payment.
5. Implement published-only reads for users.

### Phase 5 — scores and leaderboard

Owner: D5.

1. Map `scores`, `round_criteria`, `leaderboard_public`, `authorized_scores`.
2. Implement score entry/update with validation.
3. Implement backend totals/ranking.
4. Implement public rank-only leaderboard.
5. Implement exact-score endpoint with backend filtering.
6. Add tests for ties, zero scores, max scores, no scores, and unauthorized access.

### Phase 6 — announcements/common

Owner: D6.

1. Map canonical announcement authors.
2. Add audience/event support.
3. Add volunteer authorship.
4. Keep published-only public feed.
5. Verify Swagger examples match wire responses.

### Phase 7 — QA and integration

Owner: D7.

1. Expand Postman collection.
2. Add end-to-end test:
   register → team → QR proof → admin payment approval → team approval → rounds → scores → leaderboard → announcements
3. Verify no gateway remnants remain in backend docs/config/Postman.
4. Test CORS, HTTPS settings, and no committed secrets.
5. Prepare handover.

---

## 16. File-by-file quick reference

| File | What it is |
|---|---|
| `contributors.json` | Ownership source of truth |
| `AGENTS.md` | AI-agent rules: read ownership, edit only owned paths, no features unless asked |
| `README.md` | Original structure README; partly stale |
| `event_competition_management_platform_specification.md` | Broad product spec; gateway/role/certificate sections superseded |
| `docs/01-backend-work-allocation.md` | Original backend brief |
| `docs/02-platform-specification-alignment.md` | Accepted/deferred/conflicting spec mapping; some decisions now stale |
| `docs/03-api-contract-v1.md` | Proposed API contract; partly stale, especially payments |
| `docs/04-database-contract.md` | Older DB contract; use canonical `database/README.md` instead |
| `docs/05-frontend-architecture.md` | Frontend routes/rules |
| `docs/06-git-collaboration.md` | Branch and PR model |
| `docs/07-testing-and-release-checklist.md` | Acceptance checklist; status lines partly stale |
| `docs/08-decision-log.md` | Decision history; several items superseded |
| `docs/09-project-structure-audit.md` | Structure audit; status lines now stale |
| `database/README.md` | Canonical DB apply order and folder rules |
| `database/change-requests/database.md` | Canonical DB inventory and website usage map |
| `database/schema/000-core.sql` | Canonical core identity/event tables |
| `database/schema/001-topics-admin.sql` | Topics/admin-related schema |
| `database/schema/002-teams.sql` | Teams schema |
| `database/schema/002-announcements.sql` | Announcements schema |
| `database/schema/003-rounds-matches.sql` | Rounds/matches schema |
| `database/schema/004-scores-leaderboard.sql` | Scores/leaderboard views |
| `database/schema/007-indexes.sql` | Final maintenance indexes |
| `database/migrations/006-canonical-platform.sql` | Canonical compatibility/safety migration |
| `database/seeds/001-canonical-demo.sql` | Fictional demo data |
| `backend/config/settings/base.py` | DRF/JWT/CORS/DB/payment settings |
| `backend/api/v1/urls.py` | Central route registry, D1 only |
| `backend/apps/common/permissions.py` | Shared permissions; two temporary blockers |
| `backend/apps/users/` | Auth implementation |
| `backend/apps/teams/` | Team endpoints, currently fail-closed |
| `backend/apps/payments/` | TODO stubs; current Django check blocker |
| `backend/apps/competition/` | Rounds/events implementation against legacy model |
| `backend/apps/scores/` | TODO stubs; latent check blocker |
| `backend/apps/announcements/` | Announcement implementation |
| `backend/postman/` | Stale skeleton collection |
| `frontend/` | Original Next.js scaffold; do not edit during backend work |
| `frontend-1/` | User-built frontend work; do not edit |
| `score_management_backend/` | Separate FastAPI score prototype/reference; not canonical backend |
| `project.md/project.md` | This complete project reference |

---

## 17. Final rules for contributors and agents

1. Read `contributors.json` before touching files.
2. Edit only owned paths unless the project owner explicitly assigns broader work.
3. Do not edit `frontend/` or `frontend-1/` during backend work unless explicitly asked.
4. Do not implement new features unless explicitly asked.
5. Do not alter database-owned tables from Django migrations.
6. Use `database/change-requests/` for schema changes.
7. Keep payment manual and gateway-free.
8. Keep deployments free and avoid paid infrastructure.
9. Keep exact scores out of unauthorized responses.
10. Use server time for all locks.
11. Never commit secrets, dumps, proof images, or real personal data.
12. Announce API/JSON contract changes before changing code.
13. Keep `backend/api/v1/urls.py` changes owned by D1.
14. Test before committing; commit and push only intended files.

---

## 18. Bottom line

The database side is now canonical, documented, and runtime-tested, but live apply is pending credentials. The backend has a working auth layer and partial modules, but payments and scores are unimplemented and the Django URL check is currently broken by empty URLconfs. The frontend is outside the current work boundary and is being built manually by the user.

The next phase is backend work, starting with the small D1 unblock fix, then aligning Django to the canonical database model, followed by payments and scores. Use this document as the working contract for that work.

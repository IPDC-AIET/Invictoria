# Platform Specification Alignment — Invictoria

## Source documents

- `docs/01-backend-work-allocation.md` — authoritative backend work brief supplied by the project owner.
- `event_competition_management_platform_specification.md` — broader platform specification pulled from the repository.
- `Technical_Debate_Backend_Team_Work_Allocation.pdf` — PDF copy of the backend brief.
- `contributors.json` — current team roster and path ownership.

This repository currently contains **file structure and documentation only**. Application implementation is not included.

---

## 1. Authoritative MVP decisions

Where the two documents disagree, the following decisions apply to the 48-hour MVP:

| Topic | Authoritative decision | Reason |
|---|---|---|
| Backend | Python + Django REST Framework | Backend work brief |
| Database | PostgreSQL, schema owned by DB team | Backend work brief |
| Authentication | JWT access/refresh + role permissions | Backend work brief |
| Roles for MVP | `ADMIN`, `TEAM_USER` | Backend work brief |
| Payment gateway | None — QR code + manual payment proof upload + admin approval + confirmed ticket (no Stripe, no Razorpay) | User decision; supersedes backend work brief (`docs/08` #6 → superseded by #20) |
| Frontend | Next.js 16 App Router + React 19 | User decision in this repository |
| API prefix | `/api/v1` | Backend work brief |
| Team size | **To confirm** — spec says strict 2 members; current SQL allows 1–4 | Conflict not yet resolved |
| Delivery | Working end-to-end MVP in 48 hours | Backend work brief |

---

## 2. Specification mapping

### 2.1 Accepted into the MVP

These items from the platform specification align with the backend brief and should be implemented:

| Specification item | MVP treatment | Owner |
|---|---|---|
| Secure signup/login, hashed passwords | Implement with Django hashing + JWT | D1 |
| Server-side role checks on every endpoint | Explicit DRF permission classes | D1 + all owners |
| Team creation/profile and team ownership | Implement for logged-in team only | D2 |
| Admin team review workflow | Approve/reject separate from payment | D2 |
| Payment status server-verified | Admin-verified payment proof; admin approval in admin panel; no gateway signature/webhook | D3 |
| Event/round listing with published-only data | Team Users see published records only | D4 |
| Backend-calculated leaderboard | Ranking calculated in backend, never frontend | D5 |
| Exact score privacy | Strip other teams' scores in backend response | D5 |
| Announcements listing | Published announcements for participants | D6 |
| API documentation | `drf-spectacular` at `/api/schema/` and `/api/docs/` | D6 + D7 |
| Server time for start/end rules | Use server clock, not browser clock | D4 |
| No secrets in frontend/source | Environment variables only | D1 + D7 |

### 2.2 Deferred beyond the 48-hour MVP

These items are present in the platform specification but are **not** in the backend work allocation and should not block the MVP:

| Specification item | Decision |
|---|---|
| Stripe Checkout | Removed — no payment gateway; replaced by QR + manual payment proof + admin approval + confirmed ticket |
| `PARTICIPANT`, `VOLUNTEER`, `SUPER_ADMIN` role lifecycle | Deferred; MVP uses `ADMIN` and `TEAM_USER` |
| Join-request workflow with team leader accept/reject | Deferred until strict 2-member team rule is confirmed |
| Socket.io/WebSocket live scoreboard | Deferred; polling may be used if needed |
| Digital certificates + QR verification | Deferred | The **payment QR code** and **payment-confirmed ticket** in this payment model are *not* digital certificates and *not* venue/check-in QR verification; those remain deferred. "Confirmed ticket" here = payment/team confirmation shown in the user dashboard. |
| AI chatbot with live DB context | Deferred |
| Audit logs table for volunteer edits | Deferred |
| Unified notification bell / inbox | Deferred; simple announcements are in MVP |
| Task scheduler / Celery | Deferred |

### 2.3 Conflicts requiring a decision

| Conflict | Current state | Required action |
|---|---|---|
| Stripe vs Razorpay vs no gateway | Spec says Stripe; brief says Razorpay; user decision removes any payment gateway | **No payment gateway.** QR code + user payment-image upload + admin approval + confirmed ticket. Stripe removed from docs; Razorpay references superseded. Generic spec text read as overridden. See `docs/08` #6 → #20. Stripe references inside `event_competition_management_platform_specification.md` are superseded here (that file is not edited in this docs-scoped change). |
| Django vs Node/FastAPI | Spec lists Node/FastAPI; brief says Django + DRF | Use Django + DRF. |
| React Vite vs Next.js | Spec suggests React/Vite; repo now uses Next.js 16 + React 19 | Use Next.js as updated by project owner. |
| Team size 2 vs 1–4 | Spec says strict 2; `database/schema/002-teams.sql` currently allows 1–4 | DB2 + D2 must confirm before implementation. |
| `users` table vs `admins` + team-owned records | Spec defines `users`; current DB split defines `admins`, `teams`, `team_members` | D1 + DB1 + DB2 must agree the final user/admin relationship. |
| Payments table ownership | Backend brief requires payments; `docs/04` says payment tables are not assigned in schema files, but `database/schema/001-core.sql` (owner DB1, not listed in this file or `contributors.json`) already creates `payment_orders`/`payments`/`webhook_events`, and `database/migrations/005-team-module.sql` (unowned) adds payment fields to `teams` | Project owner must assign a DB owner and canonical schema track; payment schema must be reworked for QR + proof + admin approval via `database/change-requests/`. `docs/04` should reconcile. (Not editing SQL in this docs-scoped change.) |
| Announcements/competitions tables | Backend brief requires them; current DB split has no dedicated file | Assign to an existing DB owner before implementation. |

---

## 3. Work-required map

| Work item | Owner | Reference |
|---|---|---|
| Django settings, JWT, permissions, auth APIs | D1 | `docs/01-backend-work-allocation.md`, `docs/03-api-contract-v1.md` |
| Team create/profile/admin status APIs | D2 | `docs/03-api-contract-v1.md`, `docs/04-database-contract.md` |
| QR payment info + payment-proof upload + admin approval + confirmed ticket | D3 (+ admin review; DB owner TBD) | `docs/03-api-contract-v1.md` |
| Competition/current + rounds APIs | D4 | `docs/03-api-contract-v1.md` |
| Score entry/update + leaderboard API | D5 | `docs/03-api-contract-v1.md`, `database/schema/004-scores-leaderboard.sql` |
| Announcements + common responses + Swagger | D6 | `docs/03-api-contract-v1.md` |
| Postman collection, QA, deployment, handover | D7 | `docs/07-testing-and-release-checklist.md` |
| Next.js App Router screens and API client | F1–F4 | `docs/05-frontend-architecture.md` |
| PostgreSQL schema, seeds, queries | DB1–DB4 | `docs/04-database-contract.md` |
| Branch naming, CODEOWNERS, conflict prevention | All | `docs/06-git-collaboration.md` |

---

## 4. Consolidated security rules

1. Passwords are hashed by Django; no plain-text passwords.
2. Admin endpoints are protected by explicit `ADMIN` permission.
3. Team Users can read/write only their own team data and payment status.
4. Every request is validated with DRF serializers and permission checks.
5. Secrets stay in environment variables:
   - `DJANGO_SECRET_KEY`
   - `DATABASE_URL`
   - no payment-gateway secrets exist (no `STRIPE_*`, no `RAZORPAY_*`)
6. No payment gateway. Payment amount/QR payee details come from server configuration, never from the browser. User payment claims are not trusted.
7. Payment confirmation requires explicit **admin approval** of uploaded payment proof; only `ADMIN` can approve or reject.
8. Payment approval is idempotent; repeated actions must not create duplicate confirmed tickets. No payment-gateway webhook exists.
9. Payment status and approval status remain separate fields/states.
10. Competition-only access requires authentication + role + ownership + payment state + approval state.
11. Deployment uses HTTPS and an explicit CORS allowlist.
12. Database schema changes go through the database team's change-request process.

---

## 5. Open questions for the project owner

1. Is the team size strictly **2 members** or up to **4 members**?
2. Who owns the PostgreSQL tables for **payments**, **announcements**, and **competitions**?
3. Should `admins` and team users be separate tables, or one `users` table with roles?
4. What is the registration fee and currency, what QR payee details (UPI ID / bank) and QR image asset should be shown, what payment-proof formats/size are accepted, is a UTR/reference required, and what is the proof retention policy? (Replaces "registration fee and currency for Razorpay test orders".)
5. What are the judging criteria, maximum marks and tie-break rules?
6. Which announcements are public and which are team-only?
7. What is the production frontend origin for CORS?

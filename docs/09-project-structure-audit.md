# Project Structure Audit — Invictoria

Date: 2026-11-29  
Scope: repository structure, ownership metadata, documentation and validation status. This is not an implementation audit.

---

## 1. Overall verdict

**Structure:** suitable for parallel work by 15 contributors across 3 teams.  
**Functionality:** not complete — backend and feature screens are intentionally placeholders.  
**Documentation:** complete for planning and handover.  
**Testing:** frontend and SQL parse pass; backend Django checks fail because application models/views are not implemented.

---

## 2. Root files

| Item | Status | Note |
|---|---|---|
| `README.md` | Present | Updated tree and branch model |
| `AGENTS.md` | Present | 15 contributors, DB1–DB4, Next.js stack |
| `contributors.json` | Present | Machine-readable roster; JSON valid |
| `.github/CODEOWNERS` | Present | Backend D1–D7, Frontend F1–F4, Database DB1–DB4 |
| `.gitignore` | Present | Ignores `node_modules/`, `.next/`, `.env`, `__pycache__` |
| `event_competition_management_platform_specification.md` | Present | Broader product spec |
| `Technical_Debate_Backend_Team_Work_Allocation.pdf` | Present | Backend brief PDF |
| `docs/` | Complete | README index + 9 numbered planning/handover documents |

---

## 3. Backend structure

| Item | Status | Note |
|---|---|---|
| `backend/manage.py` | Present | Uses `config.settings.dev` |
| `backend/config/settings/{base,dev,prod}.py` | Present | DRF, JWT, CORS, PostgreSQL, Swagger configured |
| `backend/api/v1/urls.py` | Present | Central v1 URL registry owned by D1 |
| `backend/apps/common/` | Present | Shared permission/pagination/response placeholders |
| `backend/apps/users/` | Present | D1 auth placeholder |
| `backend/apps/teams/` | Present | D2 teams placeholder |
| `backend/apps/payments/` | Present | D3 payment placeholder. **Documentation target model: no payment gateway; QR + payment-proof upload + admin approval + confirmed ticket.** Code unchanged in this docs-scoped change; currently `razorpay.py` + `webhooks.py` TODOs on disk. Suggested doc-only target naming: drop `razorpay.py`; payment admin review under `docs/03` §4. |
| `backend/apps/competition/` | Present | D4 competition/round placeholder |
| `backend/apps/scores/` | Present | D5 score/ranking placeholder |
| `backend/apps/announcements/` | Present | D6 announcement placeholder |
| `backend/tests/{integration,e2e}/` | Present | `.gitkeep` placeholders |
| `backend/postman/` | Present | Skeleton collection |
| `backend/.env.example` | Present | No committed secrets |
| `backend/requirements.txt` | Present | Python dependencies install successfully |

### Backend gaps

- `users.User` model is not implemented, so `python manage.py check` fails.
- `apps/common.pagination.ApiPagination` and `apps.common.exceptions.api_exception_handler` are referenced in settings but not implemented.
- All models/serializers/views/urls contain TODO placeholders only.
- No actual migrations exist; this is intentional until the DB team confirms the integration approach.
- No real API endpoints are working.
- Postman collection is a skeleton, not full endpoint coverage.
- Payment, announcement and competition table ownership is unresolved in the DB schema split. Payment model documented as no-gateway QR + proof + admin approval + confirmed ticket (`docs/08` #20); Razorpay payment tables on disk (`database/schema/001-core.sql`) need DB-team rework via `database/change-requests/`; `stripe_session_id` in `database/migrations/005-team-module.sql` needs dropping; SQL not edited in this docs-scoped change.

---

## 4. Frontend structure

| Item | Status | Note |
|---|---|---|
| `frontend/package.json` | Present | Next.js 16.4.x + React 19.3.x |
| `frontend/next.config.mjs` | Present | Minimal Next config |
| `frontend/.env.example` | Present | `NEXT_PUBLIC_*` only |
| `frontend/app/` | Present | App Router routes for all MVP screens |
| `frontend/src/api/**` | Present | F1 placeholders |
| `frontend/src/auth/**` | Present | F1 placeholders |
| `frontend/src/components/**` | Present | F1 placeholders |
| `frontend/src/features/**` | Present | F2/F3 placeholders |
| `frontend/src/styles/**` | Present | F4 placeholder |
| `frontend/tests/` | Present | Node test runner smoke test |
| `npm test` | Pass | 1 test passing |
| `npm run build` | Pass | 14 static routes generated |

### Frontend gaps

- Screens are minimal placeholders, not implemented UI.
- API client is not implemented.
- Auth context/route guards are not implemented.
- Payment checkout is not implemented. **Documented target:** `RazorpayCheckout.jsx` → `PaymentQr.jsx` + `PaymentProofUpload.jsx` (doc-only rename; currently `RazorpayCheckout.jsx` TODO F2 on disk; no payment-gateway SDK; admin payment review + confirmed ticket in `docs/03`/`docs/05`).

---

## 5. Database structure

| Item | Status | Note |
|---|---|---|
| `database/schema/001-topics-admin.sql` | Present | DB1 akash |
| `database/schema/002-teams.sql` | Present | DB2 avin |
| `database/schema/003-rounds-matches.sql` | Present | DB3 soham |
| `database/schema/004-scores-leaderboard.sql` | Present | DB4 manju |
| `database/queries/leaderboard.sql` | Present | DB4 manju |
| `database/seeds/.gitkeep` | Present | Placeholder |
| `database/change-requests/.gitkeep` | Present | Placeholder |
| `database/backups/.gitkeep` | Present | Placeholder |
| PostgreSQL parser validation | Pass | 5 SQL files parsed successfully |

### Database gaps

- No live PostgreSQL connection details were supplied, so schema apply was not executed.
- Payment tables are missing from the four owner files (note: `database/schema/001-core.sql`, stated owner DB1, already creates `payment_orders`/`payments`/`webhook_events`; reconcile; rework for no-gateway QR + proof + admin approval + ticket model per `docs/08` #20; no SQL edited here).
- Announcement table is missing.
- Competition/event table is missing.
- Spec tables `notifications`, `certificates`, `audit_logs`, `team_join_requests` are deferred or unassigned.

---

## 6. Documentation structure

| File | Purpose |
|---|---|
| `docs/01-backend-work-allocation.md` | Complete backend team brief |
| `docs/02-platform-specification-alignment.md` | Spec mapping, accepted/deferred/conflicting items |
| `docs/03-api-contract-v1.md` | Proposed API contract with examples |
| `docs/04-database-contract.md` | DB ownership, schema status and integration rules |
| `docs/05-frontend-architecture.md` | Next.js/React routes and ownership |
| `docs/06-git-collaboration.md` | Branching, ownership and conflict prevention |
| `docs/07-testing-and-release-checklist.md` | Definition of done and current test status |
| `docs/08-decision-log.md` | Decisions and open questions |
| `docs/09-project-structure-audit.md` | This audit |

---

## 7. Required next decisions

1. Confirm strict team size: 2 members or 1–4 members.
2. Assign DB owner for payment, announcement and competition tables; reconcile `database/schema/` vs `database/migrations/` tracks; rework payment schema for no-gateway QR + proof + admin approval + ticket model.
3. Decide whether `admins` and team users are separate tables or one `users` table with roles.
4. Supply `DATABASE_URL` for live PostgreSQL schema apply.
5. Confirm registration fee, currency, QR payee details (UPI/bank) + QR asset, payment-proof format/retention, and judging rules.
6. Implement D1–D7 backend modules before expecting APIs to work.

---

## 8. Validation summary

| Check | Result |
|---|---|
| JSON validation | Pass — 4 JSON files valid |
| Frontend tests | Pass |
| Frontend production build | Pass |
| Frontend dependency audit | Pass — 0 production vulnerabilities |
| SQL parse validation | Pass — 5 files |
| Python compile | Pass |
| Django `manage.py check` | Fail — `users.User` not implemented |
| Pytest | Fail — Django setup cannot load placeholder user model |
| Git push | Not performed |

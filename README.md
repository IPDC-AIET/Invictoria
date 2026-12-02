# Invictoria — Technical Debate Competition Platform

Platform for **IPDC** (4–5 December), run by IPDC-AIET. It handles team registration, manual payment verification, debate rounds, scoring, leaderboards, and announcements.

> **Start here:** [`project.md/project.md`](project.md/project.md) is the single working reference (status, decisions, ownership, blockers). This README is only an entry point.

| | |
|---|---|
| Backend | Python · Django · Django REST Framework · JWT |
| Frontend (active) | [`frontend-1/`](frontend-1/) — Vite · React 19 · TypeScript · Tailwind |
| Frontend (scaffold) | [`frontend/`](frontend/) — Next.js 16 App Router (owned by F1–F4) |
| Database | PostgreSQL 15+, supplied via `DATABASE_URL` |
| Remote | `https://github.com/IPDC-AIET/Invictoria.git` (`main`) |

## Product decisions that shape the code

- **No payment gateway.** Static QR + screenshot upload + admin verification. No Stripe/Razorpay, no webhooks, no paid services.
- **Zero budget.** Free-only deployment; leaderboard uses **2-second API polling** — no WebSockets, Redis, or Pusher.
- **Strict 1–2 member teams**, event-scoped, names unique per event.
- **Separate identities:** `users` (`USER`, `PARTICIPANT`, `VOLUNTEER`) and `admins` (`ADMIN`, `SUPER_ADMIN`), JWT `actor_type` claim.
- **UUID everywhere.** Public leaderboard responses are rank/team/status only — exact scores are filtered server-side.
- **Participation-only certificates.**

## Repository layout

| Path | Purpose | Details |
|---|---|---|
| [`backend/`](backend/) | Canonical Django REST API, prefix `/api/v1` | [backend/README.md](backend/README.md) |
| [`database/`](database/) | Canonical PostgreSQL schema, migrations, seeds, change requests | [database/README.md](database/README.md) |
| [`frontend-1/`](frontend-1/) | **Active UI** — run and keep this ready; do not remove the About page | — |
| [`frontend/`](frontend/) | Next.js 16 scaffold owned by F1–F4; do not edit during backend work | [frontend/README.md](frontend/README.md) |
| [`docs/`](docs/) | Planning and handover docs (API contract, DB contract, decision log…) | [docs/README.md](docs/README.md) |
| [`project.md/`](project.md/) | The complete project reference | [project.md/project.md](project.md/project.md) |
| `backend/score_management_backend/` | Reference FastAPI scoring prototype (ranking rules ported to `apps/scores/engine.py`) | — |
| [`contributors.json`](contributors.json) | Machine-readable contributor/ownership map (mirrored in `.github/CODEOWNERS`) | — |

## Quick start

### 1. Database

Apply in order (see [`database/README.md`](database/README.md)):

```text
schema/000-core.sql → 001-topics-admin.sql → 002-teams.sql → 002-announcements.sql
→ 003-rounds-matches.sql → 004-scores-leaderboard.sql
→ migrations/006-canonical-platform.sql → schema/007-indexes.sql
→ migrations/008-medium-priority-fixes.sql
→ migrations/010-admin-role-restored.sql
# optional demo data: seeds/001-canonical-demo.sql
```

`migrations/009-super-admin-only.sql` is historical and must be skipped on a fresh database. See [docs/10-deployment.md](docs/10-deployment.md).

Do not apply legacy `schema/001-core.sql` or `migrations/005-team-module.sql` to a fresh database.

### 2. Backend

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env          # names only — never commit real values
python manage.py runserver --settings=config.settings.dev
python -m pytest -q           # SQLite test settings; no live PostgreSQL needed
```

Interactive API docs: `/api/docs/` · schema: `/api/schema/`

### 3. Frontend

```bash
cd frontend-1
npm install
npm run dev        # Vite dev server
npm run typecheck  # tsc -b
npm run lint       # eslint
```

Point the UI at the API with `VITE_API_URL` (see `frontend-1/src/utils/auth.ts`).

## Documentation map

| Doc | Contents |
|---|---|
| [`project.md/project.md`](project.md/project.md) | Current status, authority order, product decisions, blockers |
| [`docs/03-api-contract-v1.md`](docs/03-api-contract-v1.md) | Endpoint paths, examples, permissions |
| [`docs/04-database-contract.md`](docs/04-database-contract.md) | DB ownership, schema files, integration rules |
| [`docs/06-git-collaboration.md`](docs/06-git-collaboration.md) | Branches, PRs, conflict prevention |
| [`docs/07-testing-and-release-checklist.md`](docs/07-testing-and-release-checklist.md) | Definition of done and validation status |
| [`docs/08-decision-log.md`](docs/08-decision-log.md) | Authoritative decisions and open questions |
| [`docs/10-deployment.md`](docs/10-deployment.md) | Free production deployment: Render, Neon, Vercel, Cloudflare R2 |
| [`event_competition_management_platform_specification.md`](event_competition_management_platform_specification.md) | Original broad spec — **many statements are stale** |

## Contributing rules

- Stay inside paths owned in [`contributors.json`](contributors.json) / `.github/CODEOWNERS`; backend, database, and frontend folders are owned by their teams.
- Schema changes go through `database/change-requests/` — Django must never create or alter tables (`managed = False`, state-only migrations).
- Never reintroduce payment gateways, webhooks, secrets, or paid realtime services.
- Never commit credentials or real database dumps; `.env.example` holds names only.
- Check the authority order in `project.md/project.md` §1 before trusting older documents.

## Status

Database schema/seed/docs, the Django backend, and the active `frontend-1` UI are code-complete and verified. Remaining external dependency: a live PostgreSQL `DATABASE_URL` plus real event data for production.

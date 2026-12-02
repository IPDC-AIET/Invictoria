# `backend/` — Django REST API

Invictoria's canonical Django REST backend. The physical PostgreSQL schema belongs to the `database/` team; this folder owns application access, business rules, and HTTP contracts only.

| Decision | Value |
|---|---|
| API prefix | `/api/v1` |
| Identity | Separate `users` and `admins` tables; JWT `actor_type` claim |
| Roles | `USER`, `PARTICIPANT`, `VOLUNTEER` (users); `ADMIN`, `SUPER_ADMIN` (admins) |
| Payments | Manual QR screenshot upload + admin verification; no gateway, webhooks, or paid services |
| Scores | Exact scores filtered by backend; public leaderboard is rank-only for 2-second polling |
| Docs | `/api/schema/` and `/api/docs/` |
| Tests | SQLite via `config.settings.test`; canonical tables created by fixtures |

## Architecture rules

- Django models map database-owned tables with `managed = False`. Do not create or alter those tables from Django.
- Migration files in `apps/*/migrations/` are **state-only markers** so `makemigrations --check` is clean. Schema changes go through `database/change-requests/`.
- Teams are event-scoped and strictly 1–2 members: `leader_id` plus nullable `member_2_id`. Team names are unique per event, trimmed, and case-insensitive.
- One leader `PAIR_TOTAL` proof covers both member payment rows; rejected proofs are retained and a fresh proof creates new active rows.
- Server time locks apply to rounds and scoring. Only super admins can edit round details after the scheduled start.
- Exact scores never appear in public leaderboard responses.

## Folder map

| Path | Purpose |
|---|---|
| `config/settings/` | `base.py`, `dev.py`, `prod.py`, `test.py` |
| `config/urls.py`, `asgi.py`, `wsgi.py` | Project entry points |
| `api/v1/urls.py` | Central v1 route registry |
| `apps/` | Feature apps listed below |
| `conftest.py`, `tests/factories.py` | Canonical schema fixtures and factories for pytest |
| `score_management_backend/` | Reference FastAPI scoring prototype; ranking rules ported into `apps/scores/engine.py` |
| `postman/` | Postman collection for the implemented routes |
| `.env.example` | Variable names only — never commit real values |

## App ownership

| App | Owner | Responsibility |
|---|---|---|
| `common` | D6 with D1 | Permissions, audit/notification services, certificates, pagination, response/error envelope |
| `users` | D1 | Canonical user/admin identity, JWT auth, refresh and logout |
| `teams` | D2 | Registration, join requests, approval, volunteer assignment |
| `payments` | D3 | Server-managed QR config, private proof storage, admin review, tickets |
| `competition` | D4 | Events, rounds, criteria, time locks |
| `scores` | D5 | Score entry, exact-score filtering, rank-only leaderboard |
| `announcements` | D6 | Admin/volunteer authorship and published-only audience feed |

## Implemented routes

All paths below are relative to `/api/v1`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `auth/register` | Public | Register a `USER` account |
| POST | `auth/login` | Public | User login; access + refresh tokens |
| POST | `admin/auth/login` | Public | Admin login; `actor_type=admin` token |
| POST | `auth/token/refresh` | Public | Refresh an access token |
| GET | `auth/me` | Authenticated | Current user or admin profile |
| POST | `auth/logout` | Public | Blacklist a refresh token when the blacklist app is enabled |
| POST | `teams` | Participant | Register a solo or pair team |
| GET/PUT/PATCH | `teams/me` | Authenticated | Read/update the caller's team |
| POST | `teams/{team_id}/join-requests` | Authenticated | Request to join a solo team |
| GET | `teams/{team_id}/join-requests/list` | Member/admin/volunteer | List join requests |
| GET | `admin/teams` | Admin | List teams with optional filters |
| PATCH | `admin/teams/{id}/status` | Admin | Approve or reject a team |
| PATCH | `admin/teams/{id}/assign-volunteer` | Admin | Assign a volunteer |
| PATCH | `teams/join-requests/{id}/review` | Team leader | Accept or reject a join request for own team |
| PATCH | `admin/team-join-requests/{id}/review` | Admin | Accept or reject a join request globally |
| PATCH | `volunteer/team-join-requests/{id}/review` | Volunteer | Accept or reject a join request for an assigned team |
| GET | `payments/qr` | Authenticated | Server-managed payee, amount, and QR URL |
| GET | `payments/qr-image/{id}` | Authenticated | Private QR image bytes |
| POST | `payments/submit-proof` | Participant | Upload a JPEG/PNG payment screenshot |
| GET | `payments/me` | Authenticated | Caller's payment obligations |
| GET | `payments/me/ticket` | Authenticated | Confirmed payment ticket |
| GET | `admin/payment-config` | Admin | List payment configuration |
| GET/PATCH | `admin/payment-config/{id}` | Admin | Update payment configuration |
| GET | `admin/payments` | Admin | Review queue |
| GET | `admin/payments/{id}` | Admin | Payment detail |
| GET | `admin/payments/{id}/proof` | Admin | Private proof download |
| POST | `admin/payments/{id}/approve` | Admin | Verify submitted proof |
| POST | `admin/payments/{id}/reject` | Admin | Reject with reason |
| GET | `events/current` | Eligible team/admin/volunteer | Current event and visible rounds |
| GET | `events/rounds` | Authenticated | Published rounds for non-admins |
| POST | `admin/rounds` | Admin | Create/publish a round |
| PATCH | `admin/rounds/{id}` | Admin/super admin | Update a round; server time locks |
| GET | `leaderboard` | Public | Rank-only leaderboard |
| GET | `scores/own` | Authenticated | Exact scores filtered by actor |
| POST | `admin/scores` | Admin | Enter a score |
| PUT/PATCH | `admin/scores/{id}` | Admin | Update a score |
| GET | `announcements` | Public feed | Published announcements for caller's audience |
| GET/POST | `admin/announcements` | Admin | Manage announcements |
| PATCH | `admin/announcements/{id}` | Admin | Edit an announcement |
| POST | `volunteer/announcements` | Volunteer | Create an announcement |

## Commands

```bash
pip install -r requirements.txt
python manage.py check --settings=config.settings.dev
python manage.py makemigrations --check --dry-run --settings=config.settings.test
python -m pytest -q
python manage.py runserver --settings=config.settings.dev
```

`pytest.ini` points at `config.settings.test`, which uses an in-memory SQLite database and recreates the canonical tables through `backend/conftest.py`. No live PostgreSQL instance is required for tests.

## Rules for contributors

- Never edit `frontend/` or `frontend-1/` from backend work.
- Do not reintroduce payment-gateway orders, webhooks, secrets, or paid WebSockets/Redis/Pusher.
- Keep public leaderboard responses free of exact scores, feedback, and internal IDs beyond rank/team/status.
- Add routes in the owning app first, then request registration in `api/v1/urls.py`.

See [`../project.md/project.md`](../project.md/project.md), [`../database/README.md`](../database/README.md), and [`../contributors.json`](../contributors.json).

# `backend/` — Django REST API

Python + Django REST Framework. PostgreSQL is owned by the database team; this folder owns application-side data access and business logic only.

| Decision | Value |
|---|---|
| API prefix | `/api/v1` |
| Auth | JWT access/refresh + `ADMIN` / `TEAM_USER` permissions |
| Payments | QR payment proof + admin approval |
| Docs | `/api/schema/` and `/api/docs/` |

## Folder map

| Path | Purpose |
|---|---|
| `config/settings/` | `base.py`, `dev.py`, `prod.py` — environment-based settings |
| `config/urls.py`, `asgi.py`, `wsgi.py` | Project entry points |
| `api/v1/urls.py` | Central v1 route registry (D1 only) |
| `apps/` | Feature apps — see table below |
| `tests/` | Integration and end-to-end test placeholders (D7) |
| `postman/` | Shared Postman collection (D7) |
| `.env.example` | Variable names only — never commit real values |

## App ownership

| App | Owner | Responsibility |
|---|---|---|
| `users` | D1 | Auth, JWT, current user |
| `teams` | D2 | Team registration, profile, admin approval |
| `payments` | D3 | Payment proof, admin review, ticket issuance |
| `competition` | D4 | Competition details and rounds |
| `scores` | D5 | Score entry and leaderboard ranking |
| `announcements` | D6 | Published notices |
| `common` | D6 | Permissions, pagination, responses, validators |

## Commands

```bash
pip install -r requirements.txt
python manage.py check --settings=config.settings.dev
pytest
```

## Rules

- Models, serializers and views are **placeholders** — feature implementation is not included in this structure commit.
- Do not create or alter DB-owned tables. Schema changes go through `database/change-requests/`.
- Module owners request route additions from D1; do not edit `api/v1/urls.py` directly.

See [`../docs/01-backend-work-allocation.md`](../docs/01-backend-work-allocation.md), [`../docs/03-api-contract-v1.md`](../docs/03-api-contract-v1.md) and [`../docs/07-testing-and-release-checklist.md`](../docs/07-testing-and-release-checklist.md).

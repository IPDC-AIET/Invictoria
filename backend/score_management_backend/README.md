# Score Management and Leaderboard Backend (reference service)

This folder was moved from the repository root into `backend/`. It remains the standalone FastAPI + Pydantic reference implementation for weighted score totals, tie-breaking, and visibility-controlled leaderboards.

The canonical Invictoria API is still the Django REST API in `backend/`. The reusable ranking rules from this prototype are wired into that API through `backend/apps/scores/engine.py` and are exposed by the existing JWT-authenticated/public score routes in `apps/scores`. Do not run this FastAPI app as a second public API.

> **Note:** No database is created or bundled. Implement the repository `Protocol` interfaces in `app/repositories/interfaces.py` only if this reference service is run standalone.

## Folder Structure (Grouped by Function)

- `app/schemas/score_schemas.py` — Domain, request, response, and configuration schemas
- `app/repositories/interfaces.py` — Abstract repository protocols for the DB team
- `app/auth/dependencies.py` — Role-based authentication & admin-only guards
- `app/services/errors.py` — Domain error types mapped to HTTP status codes
- `app/services/score_service.py` — Score creation, updates, validation, duplicate checks, backend totals
- `app/services/leaderboard_service.py` — Leaderboard sorting, tie-break rules, ranking, visibility filtering
- `app/api/routes.py` — FastAPI route handlers (`/api/v1/scores`, `/api/v1/leaderboard`)
- `tests/fakes.py` — In-memory repository fakes (for DB-free unit testing)
- `tests/test_score_management.py` — Unit and edge-case tests
- `main.py` — FastAPI application setup

## Running Tests

```bash
pip install -r requirements.txt
pytest
```

# Testing and Release Checklist — Invictoria

This checklist combines the backend acceptance criteria with frontend and database verification. A feature is done only when it is implemented, connected to the agreed schema, validated, permission-protected, tested, documented and integrated.

---

## 1. Application and database

- [ ] Django application starts successfully.
- [ ] PostgreSQL connection works using `DATABASE_URL`.
- [ ] Backend uses the database team's agreed schema.
- [ ] No Django migration creates or alters DB-owned tables without approval.
- [ ] SQL files parse with PostgreSQL parser.
- [ ] Live schema apply has been tested with supplied credentials.

## 2. Authentication and permissions

- [ ] Team User can register and log in.
- [ ] Admin can log in with an authorized Admin account.
- [ ] JWT-protected endpoints reject missing tokens.
- [ ] JWT-protected endpoints reject invalid/expired tokens.
- [ ] Team Users cannot access Admin APIs.
- [ ] Team Users cannot access another team's private data.
- [ ] Passwords are hashed; no plain-text passwords are stored.

## 3. Teams and approval

- [ ] Team can register and view its status.
- [ ] Team profile GET/PATCH is limited to the logged-in team.
- [ ] Admin can list teams with pagination/filtering.
- [ ] Admin can approve/reject a team.
- [ ] Approval state is independent of payment state.

## 4. Payments

- [ ] Razorpay order is created on the backend.
- [ ] Amount comes from server configuration, not the browser.
- [ ] Payment signature is verified server-side.
- [ ] Webhook signature is verified server-side.
- [ ] Webhook retries are idempotent.
- [ ] Team can view only its own payment status.
- [ ] Admin can view payment status.
- [ ] Test success, failure, invalid signature and retry cases are covered.

## 5. Competition, scores and leaderboard

- [ ] Current competition details are returned.
- [ ] Team Users see only published rounds.
- [ ] Admin can create/update/publish rounds.
- [ ] Round name, sequence, dates and status are validated.
- [ ] Admin can create/update scores.
- [ ] Score range, duplicate rules and round/team validity are enforced.
- [ ] Leaderboard totals and ranking are calculated by backend logic.
- [ ] Tie, zero-score, max-score and no-score cases are tested.
- [ ] Exact scores are stripped from unauthorized responses at the backend.

## 6. Announcements and docs

- [ ] Admin can publish announcements.
- [ ] Team Users can retrieve published announcements.
- [ ] Common success/error response format is consistent.
- [ ] `/api/schema/` is available.
- [ ] `/api/docs/` documents method, path, auth, request and response for every endpoint.

## 7. Frontend integration

- [ ] `npm test` passes.
- [ ] `npm run build` passes.
- [ ] Frontend calls the deployed backend successfully.
- [ ] Frontend does not calculate ranks/totals.
- [ ] Frontend does not contain secrets.
- [ ] CORS allows only the deployed frontend origin.

## 8. Release

- [ ] Postman collection covers all key APIs.
- [ ] Success, validation failure, unauthorized and forbidden cases are tested.
- [ ] End-to-end workflow is tested with sample data:
  - register → pay → approve → access → score → leaderboard
- [ ] Environment variables are configured.
- [ ] HTTPS is enabled in deployment.
- [ ] No secrets are committed to GitHub.
- [ ] Bug list has owner, severity, status and deadline.
- [ ] Final backend handover is prepared.

---

## Current repository status

- Frontend build/tests: **pass**.
- SQL parse validation: **pass**.
- Backend Django check/pytest: **fail** — application files are still TODO placeholders; `users.User` is not implemented.
- Live PostgreSQL apply: **not run** — credentials/connection details not supplied.

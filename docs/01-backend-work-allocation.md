# Technical Debate Competition Platform — Backend Development Team Work Allocation

**7 Developers | 48-Hour Deadline**

| Decision | Value |
|---|---|
| Backend language | Python |
| Backend framework | Django + Django REST Framework |
| Database | PostgreSQL — managed by the separate database team |
| Authentication | JWT with role-based permissions |
| Payment gateway | None — QR code + manual payment proof upload + admin approval + confirmed ticket (no Stripe, no Razorpay) |
| Frontend | React / Next.js — developed by the frontend team |
| Backend team size | 7 developers |
| Delivery target | Working end-to-end MVP within 48 hours |

Purpose: make responsibilities clear, avoid duplicated work, and deliver one integrated backend.

---

## 1. Project Objective and Scope

The backend team is responsible for building the server-side system that supports the Technical Debate Competition Platform. The backend will expose secure REST APIs to the React frontend, apply competition rules, record payment proof and admin payment approval, store and retrieve data through PostgreSQL, and provide accurate scores and leaderboard results.

### Required working features

- User registration and login for Team Users; secure Admin login.
- Team profile creation, viewing and updating.
- Admin team listing and approve/reject workflow.
- Payment QR display data, payment-proof upload, admin payment approval and payment status; no payment gateway.
- Competition details, round creation and round listing.
- Admin score entry and score updates with validation.
- Leaderboard calculated by backend logic.
- Admin announcements and public/team announcement listing.
- Role-based access control and team-level data protection.
- API documentation, testing, deployment configuration and handover.

### Delivery definition

A feature is complete only when its API is implemented, connected to the agreed database schema, validated, protected by the correct permissions, tested, documented, and integrated with the frontend. A screen or button without a working backend action does not count as complete.

---

## 2. Seven-Developer Work Allocation

### Developer 1 — Backend Lead, Project Setup and Authentication

Owns architecture, shared conventions, authentication and integration decisions.

- Create the Django project and shared settings; configure Django REST Framework, CORS and environment-based settings.
- Set up PostgreSQL connectivity using the database team's supplied connection details.
- Implement or coordinate the agreed user model, registration and login endpoints.
- Configure password hashing, JWT access/refresh tokens, logout/refresh strategy and current-user endpoint.
- Implement role permissions for `ADMIN` and `TEAM_USER`; protect admin endpoints and team-owned resources.
- Review pull requests, resolve integration conflicts, maintain API contract and coordinate releases.

**Expected deliverable:** working project skeleton, settings, authentication APIs, JWT/permission configuration, shared coding conventions, integration branch and final backend merge.

### Developer 2 — Team Registration and Team Management

Owns team registration data and team lifecycle APIs.

- Review the database team's user, team and team-member schema before creating models or serializers.
- Implement team creation/registration and validation of required fields.
- Implement authenticated team profile retrieval and updates for the logged-in team's own record.
- Implement team listing/detail APIs for authorized admins.
- Implement admin approve/reject/status update workflow.
- Enforce ownership so one team cannot read or edit another team's private information.
- Coordinate registration fields and validation messages with the frontend team.

**Expected deliverable:** team registration, team profile, admin team list/detail and approval APIs, serializer validation and tests.

### Developer 3 — Payment Proof, Admin Approval and Tickets

Owns payment-proof submission, admin payment review and ticket issuance. **No payment gateway (no Stripe, no Razorpay).**

- Confirm registration fee, currency, QR payee details, payment rules and payment table fields with project owner and database team. (TODO: payee UPI ID / bank, QR image asset, fee amount + currency.)
- Expose payment QR data (static QR image/payload + fee + payee info); never accept a client-supplied amount as authoritative.
- Accept user payment-proof upload (payment image, e.g. screenshot; TODO: accepted formats, max size, optional UTR/reference) and safe storage of the uploaded file.
- Create payment submission; require admin approval before payment is confirmed.
- Implement admin-only payment review: list pending submissions, view proof, approve or reject (with reason); only `ADMIN` can approve. (TODO: confirm admin-payment endpoint ownership with Developer 2 + database team.)
- Make approval idempotent; repeated approval must not create duplicate confirmed tickets.
- On admin approval, issue a **confirmed ticket** visible in the user dashboard (`GET /api/v1/payments/me/ticket`). (TODO: confirm ticket contents.)
- Expose payment status to the relevant team and authorized admin.
- Keep payment status separate from team approval status.
- No payment-gateway webhook, signature verification, or gateway secrets. No card numbers, CVV, UPI PINs, or other sensitive payment credentials stored.

**Expected deliverable:** QR payment info, payment-proof upload, admin payment approval/rejection, confirmed-ticket issuance, payment status APIs, payment tests and setup instructions.

### Developer 4 — Competition and Round Management

Owns competition information and round configuration.

- Confirm competition, round and schedule fields with the database team and event organizer.
- Implement API to retrieve current competition information and published rounds.
- Implement admin-only create, update and publish operations for rounds.
- Validate round names, order/sequence, dates and status.
- Ensure Team Users can only see information intended to be published to participants.
- Coordinate round display fields and response format with the frontend team.

**Expected deliverable:** competition details and round APIs, validation, role restrictions and tests.

### Developer 5 — Score Management and Leaderboard

Owns score entry, score validation and ranking calculations.

- Confirm score schema, judging criteria, maximum marks and tie-break rules with the organizer and database team.
- Implement admin-only score creation and update APIs.
- Validate team, round, score range and duplicate score rules.
- Calculate totals and ranking on the backend; do not rely on frontend calculations.
- Implement leaderboard API with agreed sorting and tie-break policy.
- Ensure unpublished or unauthorized score data is not exposed if the competition rules require restricted visibility.
- Test ties, zero scores, maximum scores and teams without scores.

**Expected deliverable:** score entry/update APIs, leaderboard API, ranking logic, validation and edge-case tests.

### Developer 6 — Announcements, Common APIs and API Documentation

Owns announcements and helps standardize API usability across modules.

- Implement admin-only announcement creation and update if required for the MVP.
- Implement published announcement listing for Team Users.
- Create common response/error conventions with Developer 1.
- Help maintain consistent pagination, filtering and validation responses where needed.
- Configure `drf-spectacular` or the agreed Swagger/OpenAPI documentation.
- Document endpoint methods, paths, authentication requirements, request bodies and response examples.
- Support other developers with API integration issues and test missing edge cases.

**Expected deliverable:** announcement APIs, common response/error conventions, Swagger documentation and API integration support.

### Developer 7 — Backend QA, Integration and Deployment

Owns independent backend verification and release readiness.

- Create a Postman collection covering all agreed backend endpoints.
- Test successful, invalid, unauthorized and forbidden requests.
- Test complete workflows: register → pay → admin approval → access → score → leaderboard.
- Verify PostgreSQL persistence and check that API responses match the frontend contract.
- Test payment-proof upload success, invalid-file rejection, admin approval/rejection and confirmed-ticket issuance scenarios with Developer 3.
- Coordinate environment variables, deployment configuration, allowed CORS origins and production-safe settings.
- Track bugs, assign them to module owners, retest fixes and prepare the final backend handover.

**Expected deliverable:** Postman collection, test results, bug list, deployment configuration, environment-variable checklist and release sign-off.

---

## 3. Initial Backend API Responsibility Matrix

These are proposed API contracts. Confirm exact field names, identifiers and relationships against the database team's schema before implementation. Use a consistent prefix such as `/api/v1`.

| Module | Method | Proposed endpoint | Owner |
|---|---|---|---|
| Authentication | POST | `/api/v1/auth/register` | D1 |
| Authentication | POST | `/api/v1/auth/login` | D1 |
| Authentication | POST | `/api/v1/auth/token/refresh` | D1 |
| Authentication | GET | `/api/v1/auth/me` | D1 |
| Teams | POST | `/api/v1/teams` | D2 |
| Teams | GET | `/api/v1/teams/me` | D2 |
| Teams | PUT/PATCH | `/api/v1/teams/me` | D2 |
| Admin teams | GET | `/api/v1/admin/teams` | D2 |
| Admin teams | PATCH | `/api/v1/admin/teams/{id}/status` | D2 |
| Payments | GET | `/api/v1/payments/qr` | D3 |
| Payments | POST | `/api/v1/payments/submit-proof` | D3 |
| Payments | GET | `/api/v1/payments/me` | D3 |
| Payments | GET | `/api/v1/payments/me/ticket` | D3 |
| Admin payments | GET | `/api/v1/admin/payments` | D3 |
| Admin payments | POST | `/api/v1/admin/payments/{id}/approve` | D3 |
| Admin payments | POST | `/api/v1/admin/payments/{id}/reject` | D3 |
| Competition | GET | `/api/v1/events/current` | D4 |
| Rounds | GET | `/api/v1/events/rounds` | D4 |
| Rounds | POST | `/api/v1/admin/rounds` | D4 |
| Rounds | PATCH | `/api/v1/admin/rounds/{id}` | D4 |
| Scores | POST | `/api/v1/admin/scores` | D5 |
| Scores | PUT/PATCH | `/api/v1/admin/scores/{id}` | D5 |
| Leaderboard | GET | `/api/v1/leaderboard` | D5 |
| Announcements | GET | `/api/v1/announcements` | D6 |
| Announcements | POST | `/api/v1/admin/announcements` | D6 |
| API docs / QA | GET | `/api/schema/` and `/api/docs/` | D6 + D7 |

---

## 4. Required End-to-End Business Workflow

- **Registration:** a Team User creates an account and submits team details. The backend validates the data and saves it.
- **Payment:** no payment gateway. Frontend shows a QR code; the user pays off-platform and uploads a payment image; the backend stores the submission. The user never supplies an authoritative amount. TODO: confirm QR payee details, fee amount + currency, accepted proof formats.
- **Payment approval:** admin reviews the uploaded proof in the admin panel and approves or rejects payment. Payment approval must not automatically bypass team approval. On approval, a confirmed ticket appears in the user dashboard.
- **Approval:** admin reviews the team and approves or rejects it. Team approval is separate from payment status. Payment success must not automatically bypass approval. TODO: confirm whether payment approval and team approval are separate admin actions or combined.
- **Competition access:** the backend checks authentication, role, team ownership, payment state and approval state before granting protected access.
- **Scoring:** admin enters scores for the correct team and round. The backend validates and stores the score.
- **Leaderboard:** the backend calculates totals and ranking according to the confirmed tie-break rules and returns the results.
- **Announcements:** admin publishes notices; Team Users retrieve notices intended for participants.

---

## 5. 48-Hour Backend Execution Schedule

| Time | Backend activities | Milestone |
|---|---|---|
| Hours 0–3 | D1: Django project, settings, API conventions. D2–D6: inspect DB schema and define module contracts. D7: repository, Postman and test plan. | Project starts; schema and API contracts agreed. |
| Hours 3–8 | D1: authentication/JWT. D2: team registration. D3: payment QR + proof + admin-approval skeleton. D4: competition read APIs. D5: score model/contract. D6: docs/common responses. D7: smoke tests. | Core APIs begin working against agreed schema. |
| Hours 8–14 | Complete registration/login, team profile and admin team list/status. Set up payment-proof upload + admin approval. Add round and score APIs. | User and team workflow can be tested. |
| Hours 14–20 | Complete approval rules, QR payment + admin approval + confirmed-ticket flow, round management, score validation and announcement APIs. | Main backend modules integrated. |
| Hours 20–28 | Connect React frontend to APIs. Fix request/response mismatches. Test database persistence and permission rules. | Frontend-backend integration works. |
| Hours 28–36 | Complete leaderboard calculation, admin payment review + ticket issuance, API docs and negative tests. Fix critical defects. | Full user journey works in test environment. |
| Hours 36–42 | Run regression tests, security checks, payment test cases and end-to-end scenarios. | Release candidate ready. |
| Hours 42–48 | Deploy, configure environment variables and CORS, retest deployed APIs, prepare demo and handover. | Submission-ready working MVP. |

---

## 6. Mandatory Security and Data Rules

- Use Django's password hashing; never store plain-text passwords.
- Protect Admin APIs with explicit `ADMIN` permissions. Hiding admin buttons in React is not security.
- Restrict Team Users to their own team records and payment details.
- Validate every incoming request on the backend using serializers and permission checks.
- Store Django secret key and database credentials in environment variables, never in source control or frontend code. No payment-gateway secrets exist.
- No payment gateway. The amount shown with the QR comes from server configuration; never trust an amount supplied by the browser. Only an authorized admin can approve payment.
- No payment signature or webhook verification is required; approval is an explicit authenticated admin action. Approval is idempotent; duplicate admin actions must not create duplicate confirmed tickets.
- Validate uploaded payment proof (file type/size) on the backend; store uploaded proof securely; restrict access to the owning team + admin. Proof retention policy: TODO.
- Do not store card numbers, CVV, UPI PINs or other sensitive payment credentials. Storing the user's uploaded payment screenshot/reference is allowed per retention policy; never request full banking credentials.
- Keep payment status and registration approval status as separate fields/states.
- Do not allow a team to access competition-only features until all required payment and approval conditions are satisfied.
- Use HTTPS in deployment and configure CORS to allow only the actual frontend origin.
- Do not change or create database tables independently when the database team owns schema design. Agree on migrations and ownership before applying them.

---

## 7. Coordination with the Database Team

The database team owns database design and database management. The backend team owns application-side data access and business logic.

### Information required immediately

- Database engine/version, host, port and database name.
- Development connection credentials delivered securely.
- Final table names, column names, data types and nullability.
- Primary keys, foreign keys, unique constraints and indexes.
- User roles, team ownership relationships and registration/payment status fields.
- Payment proof upload, admin review and confirmed-ticket identifier/status fields.
- Competition, round, score and announcement schema.
- Sample development records and a clear process for schema changes.

> **Important:** do not set Django migrations to create or alter tables until the database team confirms the agreed integration approach. If the database team supplies an existing schema, map Django models to it carefully, including table and column names.

---

## 8. Git and Team Collaboration Rules

- Use one shared GitHub repository with a protected `main` branch and a shared integration branch.
- Each developer works on a separate feature branch, for example `feature/auth`, `feature/teams`, `feature/payments`.
- Commit and push small working changes frequently; do not wait until the end of the day.
- Every module owner must share endpoint paths, request examples, response examples and permission requirements with frontend developers.
- Do not independently rename endpoints or JSON fields after frontend integration begins. Announce and coordinate any contract change.
- A developer must not overwrite another developer's files or merge untested code directly into `main`.
- Developer 1 reviews architecture and security-sensitive changes; Developer 7 tracks tests and integration defects.
- Keep a shared issue list with owner, severity, status and deadline.

---

## 9. Definition of Done and Final Acceptance Checklist

### Application and database

- [ ] Django application starts successfully.
- [ ] PostgreSQL connection works using environment-based settings.
- [ ] The backend uses the database team's agreed schema.

### Authentication and permissions

- [ ] Team User can register and log in.
- [ ] Admin can log in with an authorized Admin account.
- [ ] JWT-protected endpoints reject missing or invalid tokens.
- [ ] Team Users cannot access Admin APIs or other teams' private data.

### Competition workflow

- [ ] Team can register and view its status.
- [ ] QR payment proof can be uploaded, admin-approved server-side, and a confirmed ticket issued to the user dashboard.
- [ ] Admin can approve/reject a team.
- [ ] Approved and eligible teams can access competition information.
- [ ] Admin can manage rounds and enter/update scores.
- [ ] Leaderboard totals and ranking are calculated correctly.
- [ ] Announcements can be published and retrieved.

### Testing and release

- [ ] Postman collection covers all key APIs.
- [ ] Success, validation failure, unauthorized and forbidden cases are tested.
- [ ] End-to-end workflow has been tested with sample data.
- [ ] API documentation is available.
- [ ] Deployment environment variables and CORS are configured.
- [ ] No secrets are committed to GitHub.
- [ ] Frontend has successfully called the deployed backend.

---

## 10. Daily Communication and Reporting Format

Each developer should send a short update at the start and end of each work block.

| Field | What to report |
|---|---|
| Completed | What has been implemented and committed. |
| In progress | What is currently being developed. |
| Blocked by | Missing schema, credentials, API decision, bug or dependency. |
| API status | Endpoint path, method, sample request/response and test result. |
| Next action | The next concrete task and expected completion time. |

---

## 11. Final Responsibility Summary

| Developer | Main ownership | Final deliverable |
|---|---|---|
| D1 | Project lead, setup, authentication and security | Integrated Django foundation and secure auth |
| D2 | Teams and admin approval | Team lifecycle APIs |
| D3 | Payment proof + admin approval | Payment proof upload, admin review, confirmed-ticket issuance, payment status (no payment gateway; `contributors.json` role label still says "Razorpay payments" — follow-up rename pending) |
| D4 | Competition and rounds | Competition and round APIs |
| D5 | Scores and leaderboard | Score APIs and backend ranking |
| D6 | Announcements and API documentation | Announcement APIs and Swagger docs |
| D7 | QA, integration and deployment | Test evidence and deployed backend |

---

**Team principle:** every developer owns a module, but the whole team owns the final working product. Integrate early, test continuously, and protect the 48-hour deadline.

# API Contract v1 — Invictoria

Base URL: `/api/v1`  
Authentication: `Authorization: Bearer <access_token>`  
Docs: `/api/schema/` and `/api/docs/`

> Contract status: proposed. Confirm exact field names, identifiers and relationships with the database team before implementation. Do not rename endpoints or JSON fields after frontend integration without an announced contract change.

---

## 1. Common conventions

### Success shape

```json
{
  "success": true,
  "data": {},
  "message": "Optional human-readable message"
}
```

### Error shape

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": {}
  }
}
```

### Status codes

| Code | Meaning |
|---|---|
| 200 | Successful read/update |
| 201 | Resource created |
| 400 | Validation failure |
| 401 | Missing/invalid token |
| 403 | Authenticated but forbidden |
| 404 | Resource not found |
| 409 | Conflict / duplicate / invalid state |
| 500 | Unexpected server error |

### Pagination

List endpoints use `?page=` and `?page_size=` where applicable. Responses include `count`, `next`, `previous` and `results` inside `data`.

---

## 2. Authentication — owner D1

### POST `/api/v1/auth/register`

Register a Team User.

```json
{
  "email": "team@example.com",
  "password": "strong-password",
  "full_name": "Team Leader"
}
```

Response `201`:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "team@example.com",
    "role": "TEAM_USER"
  }
}
```

### POST `/api/v1/auth/login`

```json
{
  "email": "team@example.com",
  "password": "strong-password"
}
```

Response `200`:

```json
{
  "success": true,
  "data": {
    "access": "<jwt-access-token>",
    "refresh": "<jwt-refresh-token>",
    "token_type": "Bearer"
  }
}
```

### POST `/api/v1/auth/token/refresh`

```json
{ "refresh": "<jwt-refresh-token>" }
```

### GET `/api/v1/auth/me`

Requires authentication.

Response `200`:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "team@example.com",
    "role": "TEAM_USER",
    "team_id": "uuid-or-null"
  }
}
```

---

## 3. Teams — owner D2

### POST `/api/v1/teams`

Requires `TEAM_USER`.

```json
{
  "name": "Logic Warriors",
  "institution": "AIET",
  "team_size": 2,
  "members": [
    { "name": "Leader", "email": "leader@example.com", "phone": "9876543210", "is_leader": true },
    { "name": "Member", "email": "member@example.com", "phone": "9876543211", "is_leader": false }
  ]
}
```

### GET `/api/v1/teams/me`

Requires `TEAM_USER`. Returns only the logged-in team's own record.

### PUT/PATCH `/api/v1/teams/me`

Requires ownership of the team. No client may send another team's `id`.

### GET `/api/v1/admin/teams`

Requires `ADMIN`. Supports pagination and `?status=PENDING|APPROVED|REJECTED`.

### PATCH `/api/v1/admin/teams/{id}/status`

Requires `ADMIN`.

```json
{ "status": "APPROVED" }
```

Approval is separate from payment status.

---

## 4. Payments — owner D3

**No payment gateway (no Stripe, no Razorpay).** Payment model: static **QR code** → user pays off-platform → user **uploads payment image (proof)** → submission → **admin approval in admin panel** → **confirmed ticket in user dashboard**. No payment-gateway webhook, no signature verification, no `STRIPE_*`/`RAZORPAY_*` secrets. Payment status is **separate** from team approval status. (Endpoint names below are proposed; exact naming/fields confirmed with D3 + database team.)

**Payment status (proposed, to confirm):** `PAYMENT_NOT_SUBMITTED` → `PAYMENT_SUBMITTED` → `PAYMENT_APPROVED` / `PAYMENT_REJECTED`. TODO confirm names; separate `approval_status` unaffected. Payment amount/QR payee come from server config, never the browser.

### GET `/api/v1/payments/qr`

Requires `TEAM_USER`. Returns QR payment info. No payment-gateway `key_id`.

```json
{
  "success": true,
  "data": {
    "qr_image_url": "<QR_IMAGE_URL>",
    "payee_upi_id": "<PAYEE_UPI_ID>",
    "amount": "<FEE_AMOUNT>",
    "currency": "<CURRENCY>",
    "reference": "<TEAM_OR_REFERENCE_HINT>"
  }
}
```

TODO: confirm QR image asset + hosting, payee UPI ID / bank, fee amount + currency, per-event vs global QR, any per-team reference. Amount is informational; never trusted from the browser.

### POST `/api/v1/payments/submit-proof`

Requires `TEAM_USER`. `multipart/form-data`. Upload payment proof image. Proof limited to owning team + admin. No authoritative amount accepted from client.

```text
proof_image: <image file>            # required; accepted formats/size TODO
payment_reference: <UTR or reference>  # optional; requirement TODO
```

Response `201`: payment `status: PAYMENT_SUBMITTED`. TODO confirm accepted formats, max size, storage, retention, resubmission after rejection.

### GET `/api/v1/payments/me`

Requires `TEAM_USER`. Returns only the logged-in team's payment status. Approval status is separate.

### GET `/api/v1/payments/me/ticket`

Requires `TEAM_USER`. Returns the logged-in team's **confirmed ticket**; available only after admin payment approval (and per sequencing vs team approval — TODO).

```json
{
  "success": true,
  "data": {
    "ticket_id": "<TICKET_ID>",
    "status": "PAYMENT_APPROVED",
    "event": "<EVENT>",
    "team": "<TEAM_NAME>",
    "members": ["<MEMBER>"],
    "issued_at": "<TIMESTAMP>"
  }
}
```

TODO confirm ticket contents; format (e.g. PDF/download); whether ticket also implies team approval; venue QR is separate (deferred certificates/QR verification).

### Admin payment review — `ADMIN` only

Owner: D3 payment endpoints; admin-review sequencing/ownership vs D2 team approval TODO.

- `GET /api/v1/admin/payments` — list payment submissions; filter `?status=PAYMENT_SUBMITTED|PAYMENT_APPROVED|PAYMENT_REJECTED`; pagination.
- `GET /api/v1/admin/payments/{id}` — view submission + proof (admin only).
- `POST /api/v1/admin/payments/{id}/approve` — mark payment approved; issue confirmed ticket; idempotent (repeat does not duplicate ticket).
- `POST /api/v1/admin/payments/{id}/reject` — `{ "reason": "<REASON>" }`; payment `PAYMENT_REJECTED`; user may resubmit (TODO confirm).

Only `ADMIN` can approve/reject. Payment approval does **not** automatically approve the team; team approval is separate (`PATCH /api/v1/admin/teams/{id}/status`, D2). TODO confirm combined vs separate admin action.

---

## 5. Competition and rounds — owner D4

### GET `/api/v1/events/current`

Returns the active competition details.

### GET `/api/v1/events/rounds`

Team Users receive only published rounds.

### POST `/api/v1/admin/rounds`

Requires `ADMIN`.

```json
{
  "name": "Qualifier",
  "sequence": 1,
  "starts_at": "2026-12-04T09:00:00Z",
  "ends_at": "2026-12-04T11:00:00Z",
  "status": "PUBLISHED"
}
```

### PATCH `/api/v1/admin/rounds/{id}`

Requires `ADMIN`. Validates name, sequence, dates and status.

---

## 6. Scores and leaderboard — owner D5

### POST `/api/v1/admin/scores`

Requires `ADMIN`.

```json
{
  "team_id": "uuid",
  "round_id": "uuid",
  "criterion": "Content",
  "marks": 18
}
```

### PUT/PATCH `/api/v1/admin/scores/{id}`

Requires `ADMIN`. Validates team, round, duplicate rules and score range.

### GET `/api/v1/leaderboard`

Returns backend-calculated totals and ranking.

```json
{
  "success": true,
  "data": [
    {
      "rank": 1,
      "team_id": "uuid",
      "team_name": "Logic Warriors",
      "total_marks": 92,
      "score": 92
    }
  ]
}
```

Privacy rule: public rankings may include team names and rank; exact score breakdown must be stripped for unauthorized viewers at the backend.

---

## 7. Announcements — owner D6

### GET `/api/v1/announcements`

Returns published announcements. Supports `?page=`.

### POST `/api/v1/admin/announcements`

Requires `ADMIN`.

```json
{
  "title": "Round 1 starts at 9 AM",
  "body": "Please join the competition lobby by 8:45 AM.",
  "status": "PUBLISHED"
}
```

---

## 8. API documentation — owners D6 + D7

- OpenAPI schema: `GET /api/schema/`
- Swagger UI: `GET /api/docs/`

Every endpoint entry must include method, path, authentication requirement, request body, response example and permission notes.

---

## 9. Frontend contract notes

- Frontend must not calculate ranks or totals; it renders backend values.
- Frontend must not send authoritative payment amounts.
- Frontend route guards are UX only; backend permissions are the security boundary.
- Contract changes require an announcement from the module owner before any code is changed.

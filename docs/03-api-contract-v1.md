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

### POST `/api/v1/payments/orders`

Requires `TEAM_USER`. The amount is derived from server configuration.

Response `201`:

```json
{
  "success": true,
  "data": {
    "order_id": "order_xxx",
    "amount": 49900,
    "currency": "INR",
    "key_id": "rzp_test_xxx"
  }
}
```

### POST `/api/v1/payments/verify`

```json
{
  "razorpay_order_id": "order_xxx",
  "razorpay_payment_id": "pay_xxx",
  "razorpay_signature": "signature"
}
```

The backend verifies the signature using `RAZORPAY_KEY_SECRET`.

### POST `/api/v1/payments/webhook`

Public endpoint. Verifies the `X-Razorpay-Signature` header using `RAZORPAY_WEBHOOK_SECRET`. Replays are ignored by `event_id`.

### GET `/api/v1/payments/me`

Requires `TEAM_USER`. Returns only the logged-in team's payment status.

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

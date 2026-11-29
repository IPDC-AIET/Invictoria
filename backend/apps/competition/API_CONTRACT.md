# Competition API Contract (D4 → F3)

Base: `/api/v1`  
Auth: `Authorization: Bearer <access_token>` (JWT, DRF SimpleJWT)  
Content-Type: `application/json`

Generated from real competition serializers/views/models in `backend/apps/competition/` after remap to `database/schema/003-rounds-matches.sql`.

## Status values and rules

### Round status (`Round.Status`)
- `DRAFT`
- `PUBLISHED`

### Round fields (DB-aligned)
- `id`: UUID
- `name`: string, max 120, required, unique, case-insensitive uniqueness checked in serializer
- `sequence`: positive small integer, >= 1, unique
- `description`: string or null
- `starts_at`: datetime or null
- `ends_at`: datetime or null
- `status`: `DRAFT` or `PUBLISHED`
- `published_at`: datetime or null (set by server on first publish)
- `created_at`, `updated_at`: audit timestamps (admin serializer)

### Validation rules (from `RoundWriteSerializer`)
- `name`: trimmed, required, globally unique case-insensitive.
- `sequence`: >= 1, globally unique.
- `starts_at` / `ends_at`: if both present, `ends_at` must be after `starts_at`. On partial PATCH, missing side is compared against instance.
- Publish validation: when effective status is `PUBLISHED`, `name`, `sequence`, `starts_at`, and `ends_at` are required.
- Status transitions: `COMPLETED` does not exist. `PUBLISHED -> DRAFT` is allowed (admin unpublish). `published_at` is set when a round is first published and then preserved.

## Endpoints

### 1) Get current competition

- **Method**: `GET`
- **Path**: `/api/v1/events/current`
- **Who can call**: Authenticated users passing `IsEligibleTeamOrAdmin` (admin always allowed; `TEAM_USER` allowed only when eligible; `team_is_eligible()` is currently a TODO stub returning `True` until D2/D3 models land).
- **Request body**: none

#### Current behavior
Events table is not approved yet. Endpoint is kept but returns 404 with a clear message.

`404 Not Found`
```json
{
  "detail": "Events endpoint is not available until the events table is approved."
}
```

Other errors:
`401 Unauthorized`
```json
{
  "detail": "Authentication credentials were not provided."
}
```
`403 Forbidden`
```json
{
  "detail": "Team is not eligible to access this resource."
}
```

---

### 2) List rounds

- **Method**: `GET`
- **Path**: `/api/v1/events/rounds`
- **Who can call**: Authenticated users passing `IsEligibleTeamOrAdmin`.
- **Request body**: none

#### Sample success response (`200`) — Admin (`AdminRoundSerializer`, many)
Admins receive all rounds, ordered by `sequence`.
```json
[
  {
    "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "name": "Prelims",
    "sequence": 1,
    "description": "Opening round",
    "starts_at": "2026-12-04T09:30:00Z",
    "ends_at": "2026-12-04T10:30:00Z",
    "status": "DRAFT",
    "published_at": null,
    "created_at": "2026-11-20T10:00:00Z",
    "updated_at": "2026-11-20T10:00:00Z"
  }
]
```

#### Sample success response (`200`) — Team user (`RoundPublicSerializer`, many)
Team users receive `PUBLISHED` rounds only, ordered by `sequence`.
```json
[
  {
    "id": "4fa85f64-5717-4562-b3fc-2c963f66afa7",
    "name": "Finals",
    "sequence": 2,
    "starts_at": "2026-12-05T14:00:00Z",
    "ends_at": "2026-12-05T15:30:00Z",
    "status": "PUBLISHED"
  }
]
```

Errors:
`401 Unauthorized`
```json
{ "detail": "Authentication credentials were not provided." }
```
`403 Forbidden`
```json
{ "detail": "Team is not eligible to access this resource." }
```
`404 Not Found`
```json
{ "detail": "Not found." }
```

---

### 3) Create round (admin)

- **Method**: `POST`
- **Path**: `/api/v1/admin/rounds`
- **Who can call**: Authenticated admins only (`IsAuthenticated, IsAdmin` from `apps.common.permissions`).
- **Request body**: `RoundWriteSerializer` fields (`published_at` is read-only).

#### Sample request body
```json
{
  "name": "Prelims",
  "sequence": 1,
  "description": "Opening round",
  "starts_at": "2026-12-04T09:30:00Z",
  "ends_at": "2026-12-04T10:30:00Z",
  "status": "DRAFT"
}
```

#### Sample success response (`201`) — `RoundWriteSerializer`
```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "name": "Prelims",
  "sequence": 1,
  "description": "Opening round",
  "starts_at": "2026-12-04T09:30:00Z",
  "ends_at": "2026-12-04T10:30:00Z",
  "status": "DRAFT",
  "published_at": null
}
```

Errors:
`400 Bad Request` (validation examples)
```json
{ "sequence": ["This sequence is already used."] }
```
```json
{ "ends_at": ["End must be after start."] }
```
```json
{ "starts_at": ["Required before publishing."] }
```
`401 Unauthorized`
```json
{ "detail": "Authentication credentials were not provided." }
```
`403 Forbidden`
```json
{ "detail": "You do not have permission to perform this action." }
```
`404 Not Found`
```json
{ "detail": "Not found." }
```

---

### 4) Update round (admin, partial)

- **Method**: `PATCH`
- **Path**: `/api/v1/admin/rounds/<uuid:pk>`
- **Who can call**: Authenticated admins only (`IsAuthenticated, IsAdmin`).
- **Request body**: partial `RoundWriteSerializer` fields.

#### Sample request body (publish)
```json
{
  "status": "PUBLISHED"
}
```

#### Sample success response (`200`) — `RoundWriteSerializer`
```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "name": "Prelims",
  "sequence": 1,
  "description": "Opening round",
  "starts_at": "2026-12-04T09:30:00Z",
  "ends_at": "2026-12-04T10:30:00Z",
  "status": "PUBLISHED",
  "published_at": "2026-11-20T10:00:00Z"
}
```

Errors:
`400 Bad Request`
```json
{ "ends_at": ["End must be after start."] }
```
`401 Unauthorized`
```json
{ "detail": "Authentication credentials were not provided." }
```
`403 Forbidden`
```json
{ "detail": "You do not have permission to perform this action." }
```
`404 Not Found`
```json
{ "detail": "Not found." }
```

## Serializer field reference (source of truth)

- **RoundPublicSerializer**: `id`, `name`, `sequence`, `starts_at`, `ends_at`, `status`
- **AdminRoundSerializer**: `id`, `name`, `sequence`, `description`, `starts_at`, `ends_at`, `status`, `published_at`, `created_at`, `updated_at`
- **RoundWriteSerializer**: `id`, `name`, `sequence`, `description`, `starts_at`, `ends_at`, `status`, `published_at` (`id`, `published_at` read-only)

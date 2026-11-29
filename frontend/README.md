# `frontend/` — Next.js 16 App Router + React 19

The frontend consumes the Django REST API at `/api/v1`. Backend permissions are the security boundary; route guards here are UX only.

| Decision | Value |
|---|---|
| Framework | Next.js 16 — App Router |
| UI library | React 19 |
| Test runner | Node built-in (`node --test`) |
| API base | `NEXT_PUBLIC_API_BASE_URL` |

## Folder map

| Path | Purpose |
|---|---|
| `app/` | App Router routes — one `page.jsx` per screen |
| `src/api/` | Axios client, endpoint map, auth helpers |
| `src/auth/` | Auth context and route guards |
| `src/components/` | Shared layout and UI primitives |
| `src/features/` | Feature-specific pages and components |
| `src/styles/` | Design tokens and global styles |
| `src/mocks/` | Local UI mock data |
| `src/utils/` | Display-only helpers |
| `tests/` | Node test runner smoke tests |
| `.env.example` | Only `NEXT_PUBLIC_*` variable names |

## Ownership

| ID | Responsibility |
|---|---|
| F1 | App shell, routes `/`, `/login`, `/register`, `/admin`, API client, auth, shared components |
| F2 | `/teams/**`, `/payments/**` and their feature folders |
| F3 | `/competition/**`, `/scores/**`, `/leaderboard/**`, `/announcements/**` and their feature folders |
| F4 | Global styles, mocks, frontend tests and deployment |

## Commands

```bash
npm install
npm run dev
npm test
npm run build
```

## Rules

- Do not calculate ranks, totals or payment amounts in the browser.
- Do not commit `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` or any token — only `NEXT_PUBLIC_*` values.
- Report API contract mismatches to the module owner before changing field names.

This folder is a **fresh scaffold**: files are placeholders, not implemented features. See [`../docs/05-frontend-architecture.md`](../docs/05-frontend-architecture.md) and [`../docs/03-api-contract-v1.md`](../docs/03-api-contract-v1.md).

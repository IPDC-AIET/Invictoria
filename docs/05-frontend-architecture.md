# Frontend Architecture — Invictoria

Stack: **Next.js 16 App Router + React 19**  
Owner team: F1–F4  
Repository folder: `frontend/`

---

## 1. Principles

- Next.js App Router is the routing system; React Router is not used.
- Backend permissions are the security boundary. Frontend route guards are UX only.
- The frontend must not calculate ranks, totals or payment amounts.
- Only `NEXT_PUBLIC_*` values are exposed to the browser.
- API calls go through `src/api/client.js`; screens do not hard-code base URLs.

---

## 2. Route ownership

| Route | File | Owner | Purpose |
|---|---|---|---|
| `/` | `app/page.jsx` | F1 | Home |
| `/login` | `app/login/page.jsx` | F1 | Team/admin login |
| `/register` | `app/register/page.jsx` | F1 | Team user registration |
| `/admin` | `app/admin/page.jsx` | F1 | Admin shell/dashboard |
| `/teams/register` | `app/teams/register/page.jsx` | F2 | Team registration |
| `/teams/me` | `app/teams/me/page.jsx` | F2 | Team profile |
| `/payments` | `app/payments/page.jsx` | F2 | Payment QR + payment-proof upload + status (no payment gateway) |
| `/payments/status` | `app/payments/status/page.jsx` | F2 | Payment status + confirmed ticket |
| `/competition` | `app/competition/page.jsx` | F3 | Competition details |
| `/competition/rounds` | `app/competition/rounds/page.jsx` | F3 | Published rounds |
| `/scores` | `app/scores/page.jsx` | F3 | Admin score entry |
| `/leaderboard` | `app/leaderboard/page.jsx` | F3 | Leaderboard |
| `/announcements` | `app/announcements/page.jsx` | F3 | Announcements |
| 404 | `app/not-found.jsx` | F1 | Not-found screen |

---

## 3. Shared folders

| Path | Owner | Purpose |
|---|---|---|
| `frontend/src/api/**` | F1 | Axios client, endpoint map, auth helpers |
| `frontend/src/auth/**` | F1 | Auth context and route guards |
| `frontend/src/components/**` | F1 | Shared layout and UI primitives |
| `frontend/src/utils/**` | F1 | Display-only helpers |
| `frontend/src/features/teams/**` | F2 | Team feature components |
| `frontend/src/features/payments/**` | F2 | Payment feature components (QR display, proof upload, status, confirmed ticket; no payment gateway) |
| `frontend/src/features/competition/**` | F3 | Competition feature components |
| `frontend/src/features/scores/**` | F3 | Score/leaderboard feature components |
| `frontend/src/features/announcements/**` | F3 | Announcement feature components |
| `frontend/src/styles/**` | F4 | Global styles and design tokens |
| `frontend/src/mocks/**` | F4 | Mock data for local UI work |
| `frontend/tests/**` | F4 | Frontend tests |
| `frontend/app/globals.css` | F4 | Root stylesheet imported by layout |

---

## 4. Environment variables

`frontend/.env.example`:

```text
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
```

No payment-gateway keys in frontend. (No payment gateway is used; QR payee details are served by `GET /payments/qr`. The current `frontend/.env.example` still lists `NEXT_PUBLIC_RAZORPAY_KEY_ID`, which is to be removed when code is updated; this file documents target state. `.env.example` is not edited in this docs-only change.)

Rules:

- No payment-gateway secrets in frontend code (no `STRIPE_*`, no `RAZORPAY_KEY_SECRET`/`RAZORPAY_WEBHOOK_SECRET`, no `NEXT_PUBLIC_RAZORPAY_KEY_ID`).
- Payment QR details come from backend `GET /api/v1/payments/qr`.
- Production CORS must allow only the deployed frontend origin.

---

## 5. API integration rules

- Store JWT access token securely and attach it as `Bearer <token>`.
- Refresh tokens only through `/api/v1/auth/token/refresh`.
- Do not send client-controlled payment amounts.
- **Payment components (target naming, doc-only rename; no file rename in this change):** current `frontend/src/features/payments/components/RazorpayCheckout.jsx` → `PaymentQr.jsx` + `PaymentProofUpload.jsx`. No payment-gateway SDK. (Currently `RazorpayCheckout.jsx` is an unimplemented `TODO F2` placeholder on disk.)
- **Admin payment review:** under `/admin/**` (F1 shell) + `frontend/src/features/payments/**` (F2); admin-only approve/reject of payment proof; calls admin payment endpoints (`docs/03` §4); backend `ADMIN` permission is the security boundary.
- **Confirmed ticket:** shown in user dashboard / `/payments/status`; render backend ticket data as-is.
- Render backend-provided ranks and totals as-is.
- Do not hide unauthorized scores with CSS; rely on backend filtering.
- Report contract mismatches to the module owner before changing field names.

---

## 6. Commands

```bash
cd frontend
npm install
npm run dev
npm test
npm run build
```

Current validated status: `npm test` and `npm run build` pass.

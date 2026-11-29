# Decision Log — Invictoria

| # | Decision | Status | Rationale |
|---|---|---|---|
| 1 | Repository holds file structure, ownership metadata and documentation; feature implementation is not included unless explicitly requested | Active | Project owner asked for clean structure first |
| 2 | Backend stack is Python + Django REST Framework | Active | Backend work brief |
| 3 | Database is PostgreSQL and schema is owned by DB team | Active | Backend work brief |
| 4 | Authentication is JWT with role-based permissions | Active | Backend work brief |
| 5 | MVP roles are `ADMIN` and `TEAM_USER` | Active | Backend work brief; richer spec roles deferred |
| 6 | Payment gateway is Razorpay test mode | **Superseded by #20** | Backend work brief overrides Stripe reference in generic spec; superseded by user decision: no payment gateway. See #20. |
| 7 | API prefix is `/api/v1` | Active | Backend work brief |
| 8 | Frontend stack changed to Next.js 16 App Router + React 19 | Active | Explicit project owner request |
| 9 | Vite scaffold removed | Active | Replaced by Next.js scaffold |
| 10 | Total contributors updated to 15 | Active | Backend 7 + Frontend 4 + Database 4 |
| 11 | Database owners are DB1 akash, DB2 avin, DB3 soham, DB4 manju | Active | Project owner supplied names and scopes |
| 12 | Database recreated as four owner-specific schema files | Active | Project owner asked to delete previous DB files and recreate by owner |
| 13 | Exact score privacy enforced by backend response filtering | Active | Platform specification security rule |
| 14 | Ranking/totals calculated by backend only | Active | Backend work brief |
| 15 | Socket.io, certificates, chatbot, audit logs and advanced role lifecycle are deferred | Active beyond MVP | Not in 48-hour backend work allocation. **Stripe removed** — no payment gateway; Stripe no longer deferred-but-present, it is removed from documentation. See #20. The "confirmed ticket" in #20 is a payment/team confirmation, not the deferred digital-certificate feature. QR payment ≠ deferred QR check-in verification. |
| 16 | Team size rule needs confirmation | Open | Spec says strict 2; current SQL allows 1–4 |
| 17 | DB owner for payments/announcements/competitions needs confirmation | Open | Required by backend brief but not present in four DB schema files. Note: `database/schema/001-core.sql` (stated owner DB1; unlisted here) already creates payment tables; payment schema must be reworked for no-gateway QR + proof + admin approval via `database/change-requests/`. See `docs/04`. |
| 18 | Frontend tests use Node's built-in test runner | Active | Avoids native Rollup binary blocked by local Application Control policy |
| 19 | No commit or push performed after documentation work | Active | Project owner requested "push mat kr" |
| 20 | **No payment gateway.** Payment model = static **QR code** → user uploads **payment image (proof)** → **admin approval in admin panel** → **confirmed ticket in user dashboard** | Active | User decision; supersedes #6 (Razorpay test mode). No Stripe, no Razorpay; Stripe removed from documentation. No payment-gateway webhook/signature; no payment-gateway secrets (`STRIPE_*`/`RAZORPAY_*`); no authoritative client amounts; only `ADMIN` approves payment; approval idempotent; **payment status separate from team approval**. Payment schema rework via `database/change-requests/`. "Confirmed ticket" = payment/team confirmation, not deferred digital certificates. **Docs-only change; code + SQL not modified; root `event_competition_management_platform_specification.md` Stripe references are superseded here, not rewritten.** See `docs/02`, `docs/03` §4, `docs/04`, `docs/05`, `docs/07`. TODO confirm: QR payee details + QR asset, fee + currency, proof formats/size/retention/UTR, payment status names, ticket contents, sequencing vs team approval, admin-payment endpoint ownership. |

---

## Resolution notes

- `event_competition_management_platform_specification.md` is treated as a broader product specification. Where it conflicts with the 48-hour backend brief, the backend brief and later explicit owner decisions win. Its **Stripe** payment-gateway references are superseded by #20 (no payment gateway); it is not edited in this docs-scoped change.
- `docs/02-platform-specification-alignment.md` records accepted, deferred and conflicting items.
- `docs/07-testing-and-release-checklist.md` records current test status without claiming unimplemented backend features work.

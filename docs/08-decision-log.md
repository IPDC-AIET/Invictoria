# Decision Log — Invictoria

| # | Decision | Status | Rationale |
|---|---|---|---|
| 1 | Repository holds file structure, ownership metadata and documentation; feature implementation is not included unless explicitly requested | Active | Project owner asked for clean structure first |
| 2 | Backend stack is Python + Django REST Framework | Active | Backend work brief |
| 3 | Database is PostgreSQL and schema is owned by DB team | Active | Backend work brief |
| 4 | Authentication is JWT with role-based permissions | Active | Backend work brief |
| 5 | MVP roles are `ADMIN` and `TEAM_USER` | Active | Backend work brief; richer spec roles deferred |
| 6 | Payment gateway is Razorpay test mode | Active | Backend work brief overrides Stripe reference in generic spec |
| 7 | API prefix is `/api/v1` | Active | Backend work brief |
| 8 | Frontend stack changed to Next.js 16 App Router + React 19 | Active | Explicit project owner request |
| 9 | Vite scaffold removed | Active | Replaced by Next.js scaffold |
| 10 | Total contributors updated to 15 | Active | Backend 7 + Frontend 4 + Database 4 |
| 11 | Database owners are DB1 akash, DB2 avin, DB3 soham, DB4 manju | Active | Project owner supplied names and scopes |
| 12 | Database recreated as four owner-specific schema files | Active | Project owner asked to delete previous DB files and recreate by owner |
| 13 | Exact score privacy enforced by backend response filtering | Active | Platform specification security rule |
| 14 | Ranking/totals calculated by backend only | Active | Backend work brief |
| 15 | Stripe, Socket.io, certificates, chatbot, audit logs and advanced role lifecycle are deferred | Active beyond MVP | Not in 48-hour backend work allocation |
| 16 | Team size rule needs confirmation | Open | Spec says strict 2; current SQL allows 1–4 |
| 17 | DB owner for payments/announcements/competitions needs confirmation | Open | Required by backend brief but not present in four DB schema files |
| 18 | Frontend tests use Node's built-in test runner | Active | Avoids native Rollup binary blocked by local Application Control policy |
| 19 | No commit or push performed after documentation work | Active | Project owner requested "push mat kr" |

---

## Resolution notes

- `event_competition_management_platform_specification.md` is treated as a broader product specification. Where it conflicts with the 48-hour backend brief, the backend brief and later explicit owner decisions win.
- `docs/02-platform-specification-alignment.md` records accepted, deferred and conflicting items.
- `docs/07-testing-and-release-checklist.md` records current test status without claiming unimplemented backend features work.

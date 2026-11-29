# CR-005: Canonical demo seed data

- **Requested by:** Project owner
- **Affected table(s):** all canonical tables
- **Change:** INSERT demo-only records
- **Reason:** Provide repeatable local development data for backend integration and UI testing.
- **Backward compatible:** Yes
- **Backend impact:** None; seed uses fixed UUIDs and is idempotent.
- **Frontend impact:** None.
- **Status:** APPROVED

## Rules

- Demo credentials only; no real personal data.
- No real payment screenshots or payment credentials.
- Seed file uses fixed UUIDs and `ON CONFLICT DO NOTHING` / safe upserts.
- Apply only after `migrations/006-canonical-platform.sql`.

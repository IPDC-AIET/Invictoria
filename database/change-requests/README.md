# `database/change-requests/` — schema change proposals

Owner: **DB1 (akash)**. Backend developers propose changes here; the database team reviews and applies them.

## Process

1. Copy the template below into a new file named `CR-<number>-<slug>.md`.
2. Explain the reason, affected tables/columns and any migration impact.
3. DB1 reviews; the owning DB member for the affected table approves.
4. Only then is the change applied to `schema/` and announced to backend/frontend owners.

## Template

```markdown
# CR-<number>: <short title>

- Requested by: <developer ID>
- Affected table(s): <names>
- Change: <add / alter / drop / index>
- Reason: <why it is needed>
- Backward compatible: <yes / no>
- Backend impact: <serializers, models, endpoints>
- Frontend impact: <any JSON field change>
- Status: PROPOSED | APPROVED | REJECTED | APPLIED
```

Never apply an unapproved change directly to a schema file.

## Active change requests

| CR | Title | Status |
|---|---|---|
| CR-001 | Correct announcements creator foreign key | SUPERSEDED by CR-004 |
| CR-002 | Canonical Invictoria platform schema | APPROVED |
| CR-003 | Replace leaderboard output with public rank-only view | APPROVED |
| CR-004 | Announcement authors and admin role levels | APPROVED |
| CR-005 | Canonical demo seed data | APPROVED |

## Reference documentation

- [`database.md`](database.md) — canonical database inventory, table usage, privacy rules and backend mapping notes.

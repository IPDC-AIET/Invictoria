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

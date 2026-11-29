# CR-001: Correct announcements creator foreign key

- **Requested by:** D6
- **Affected table(s):** announcements
- **Change:** ALTER (column type, nullability, foreign key target, and ON DELETE rule)
- **Reason:** Align announcements creator reference with the Django User model.
- **Backward compatible:** No
- **Backend impact:** The announcements model and serializer must reference the Django User model. The admin creation endpoint must supply the logged-in user as the creator.
- **Frontend impact:** None expected, provided the API response format remains unchanged.
- **Status:** PROPOSED

## Problem

The current announcements schema defines:

`created_by uuid REFERENCES admins(id) ON DELETE SET NULL`

However, the Django backend uses the `users_user` table, whose primary key is BIGINT (`BigAutoField`).

The current foreign key references the wrong table and uses an incompatible data type.

## Proposed change

Replace the current definition with:

`created_by bigint NOT NULL REFERENCES users_user(id) ON DELETE RESTRICT`

## Reason

- Match the Django User model's BIGINT primary key.
- Reference the actual logged-in user.
- Ensure every announcement has a creator.
- Prevent deleting a user who created announcements.

## Dependencies

Django migrations must run before creating the announcements table because they create `users_user`.

## Compatibility and migration considerations

This change is not backward compatible.

Existing announcement records and their creator references must be reviewed before applying the change.

The database team must determine an appropriate migration strategy if the announcements table already contains data.

## Additional architecture concern

The SQL schema currently defines UUID-based `users` and `admins` tables, while Django uses BIGINT-based `users_user`.

The database team must confirm the final user architecture before applying related schema changes.

The announcements schema must be applied only after the canonical user table exists.
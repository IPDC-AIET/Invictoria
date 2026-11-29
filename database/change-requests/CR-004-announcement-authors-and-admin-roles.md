# CR-004: Announcement authors and admin role levels

- **Requested by:** Project owner
- **Affected table(s):** announcements, admins
- **Change:** ALTER
- **Reason:** Support both admin and volunteer announcement authors while keeping admins separate from participants/volunteers.
- **Backward compatible:** No
- **Backend impact:** Announcement creation must set exactly one of `author_user_id` or `author_admin_id`. Admin accounts use `admins.role` (`ADMIN` or `SUPER_ADMIN`).
- **Frontend impact:** None expected if the API keeps returning a single resolved author display object.
- **Status:** APPROVED

## Decisions

- `admins` holds `ADMIN` and `SUPER_ADMIN`.
- `users` holds `USER`, `PARTICIPANT`, and `VOLUNTEER`.
- Announcements may be authored by:
  - a `VOLUNTEER` from `users` → `author_user_id`
  - an `ADMIN` or `SUPER_ADMIN` from `admins` → `author_admin_id`
- Exactly one author reference must be present.
- Legacy `created_by` remains nullable for compatibility but is not canonical.

## Supersedes

This CR supersedes `CR-001-announcements-created-by-user-reference.md`. CR-001 assumed a single BIGINT user reference; the canonical decision is UUID everywhere with separate admin and user identities.

-- ============================================================================
-- 010-admin-role-restored.sql — restore the ADMIN administrator role.
--
-- Policy: `admins.role` accepts both ADMIN and SUPER_ADMIN.
--   * ADMIN       — normal administrator access (admin panel/API).
--   * SUPER_ADMIN — full administrator access, including SUPER_ADMIN-only
--                   actions such as editing locked round details after start.
--
-- No rows are created, deleted, or promoted by this migration. Existing
-- SUPER_ADMIN accounts keep their role; an existing ADMIN row (if any) becomes
-- valid again. Safe to run after either 006 or 009.
-- ============================================================================
BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

ALTER TABLE admins ALTER COLUMN role SET DEFAULT 'ADMIN';
ALTER TABLE admins DROP CONSTRAINT IF EXISTS admins_role_check;
ALTER TABLE admins ADD CONSTRAINT admins_role_check
  CHECK (role IN ('ADMIN', 'SUPER_ADMIN'));

-- Keep the DB-level actor helper in sync: both administrator roles are admins.
CREATE OR REPLACE FUNCTION invictoria_actor_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM admins a
    WHERE a.id = invictoria_actor_admin_id()
      AND a.is_active
      AND a.role IN ('ADMIN', 'SUPER_ADMIN')
  );
$$;

COMMIT;

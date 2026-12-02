-- ============================================================================
-- 009-super-admin-only.sql — PHASE 2 SUPER_ADMIN-ONLY consolidation.
-- REVIEWED MIGRATION PLAN — NOT APPLIED / NOT RUN. No live DB in scope.
--
-- Policy: SUPER_ADMIN is the ONLY valid administrator role. The legacy
-- `ADMIN` role is removed. `superadmin@invictoria.demo` is the preserved
-- SUPER_ADMIN; its credentials are NOT changed. No admin account is created
-- or deleted by this migration. No normal USER/PARTICIPANT/VOLUNTEER touched.
--
-- SAFETY: run the PREFLIGHT query first. This migration FAILS SAFELY rather
-- than silently promoting every ADMIN to SUPER_ADMIN or locking out the
-- legitimate account. Existing `ADMIN` records must be resolved MANUALLY
-- before applying (see docs); this script does NOT auto-promote them.
--
-- ---- PREFLIGHT (run read-only first; resolve output before applying) ----
--   SELECT id, email, role, is_active FROM admins ORDER BY email;
--   -- requirement: exactly one SUPER_ADMIN, the preserved account; no ADMIN.
--   SELECT count(*) AS super_admin_count FROM admins WHERE role='SUPER_ADMIN' AND is_active;            -- expect 1
--   SELECT count(*) AS legacy_admin_count FROM admins WHERE role='ADMIN';                                -- expect 0
--   SELECT count(*) FROM admins WHERE lower(btrim(email))='superadmin@invictoria.demo'
--        AND role='SUPER_ADMIN' AND is_active;                                                            -- expect 1
--   SELECT count(*) AS null_role_count FROM admins WHERE role IS NULL;                                    -- expect 0
-- Resolution guidance (NOT auto-applied): any unexpected legacy `ADMIN` row
-- must be explicitly removed OR (only after human review, and only if it is
-- not the preserved account) merged — NEVER mass-promoted. More than one
-- active SUPER_ADMIN or a missing `superadmin@invictoria.demo` => ABORT.
--
-- ---- APPLY (in a reviewed production window, after preflight) ----
BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

-- Fail safely: abort if preflight invariants are not already satisfied.
DO $$
DECLARE
  super_count integer;
  legacy_count integer;
  preserved_count integer;
BEGIN
  SELECT count(*) INTO super_count FROM admins WHERE role = 'SUPER_ADMIN' AND is_active;
  SELECT count(*) INTO legacy_count FROM admins WHERE role = 'ADMIN';
  SELECT count(*) INTO preserved_count
    FROM admins
    WHERE lower(btrim(email)) = 'superadmin@invictoria.demo'
      AND role = 'SUPER_ADMIN' AND is_active;

  IF legacy_count > 0 THEN
    RAISE EXCEPTION '009 aborted: % legacy ADMIN row(s); resolve manually before applying', legacy_count;
  END IF;
  IF preserved_count <> 1 THEN
    RAISE EXCEPTION '009 aborted: preserved superadmin@invictoria.demo SUPER_ADMIN not found exactly once';
  END IF;
  IF super_count <> 1 THEN
    RAISE EXCEPTION '009 aborted: expected exactly one active SUPER_ADMIN, found %', super_count;
  END IF;
END $$;

-- Retire legacy ADMIN value; SUPER_ADMIN is the only valid admin role.
-- No data UPDATE: existing rows are NOT silently promoted; preflight guarantees state.
ALTER TABLE admins ALTER COLUMN role SET DEFAULT 'SUPER_ADMIN';
ALTER TABLE admins DROP CONSTRAINT IF EXISTS admins_role_check;
ALTER TABLE admins ADD CONSTRAINT admins_role_check CHECK (role = 'SUPER_ADMIN');

-- Update DB-level actor helper on existing databases so views/policies also enforce SUPER_ADMIN only.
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
      AND a.role = 'SUPER_ADMIN'
  );
$$;

-- Enforce a single SUPER_ADMIN? No: keep exactly-one preserved via app; DB
-- only enforces valid role. (No unique-on-role to avoid lockout complexity.)

COMMIT;

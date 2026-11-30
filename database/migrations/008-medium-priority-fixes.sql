-- Migration 008 -- medium-priority audit fixes.
-- Apply after 007-indexes.sql.
-- All changes are non-destructive (no DROP TABLE / DELETE).

-- ============================================================
-- 2.1 / 1.2  rounds.topic_id ON DELETE SET NULL
-- The original schema had no ON DELETE clause (default RESTRICT).
-- Django declares on_delete=SET_NULL; align the DB to match.
-- ============================================================
ALTER TABLE rounds
  DROP CONSTRAINT IF EXISTS rounds_topic_id_fkey;
ALTER TABLE rounds
  ADD CONSTRAINT rounds_topic_id_fkey
    FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE SET NULL;

-- ============================================================
-- 2.2 / 1.6  topics.created_by ON DELETE SET NULL
-- Same class of mismatch: SQL defaulted to RESTRICT, Django SET_NULL.
-- ============================================================
ALTER TABLE topics
  DROP CONSTRAINT IF EXISTS topics_created_by_fkey;
ALTER TABLE topics
  ADD CONSTRAINT topics_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES admins(id) ON DELETE SET NULL;

-- ============================================================
-- 2.3  teams.reviewed_by ON DELETE SET NULL
-- ============================================================
ALTER TABLE teams
  DROP CONSTRAINT IF EXISTS teams_reviewed_by_fkey;
ALTER TABLE teams
  ADD CONSTRAINT teams_reviewed_by_fkey
    FOREIGN KEY (reviewed_by) REFERENCES admins(id) ON DELETE SET NULL;

-- ============================================================
-- 3.1  topics.title: replace global UNIQUE with (event_id, title)
-- Two events can now share a topic name. Global topics (event_id IS NULL)
-- are still unique among themselves via the partial index below.
-- ============================================================
ALTER TABLE topics DROP CONSTRAINT IF EXISTS topics_title_unique;
CREATE UNIQUE INDEX IF NOT EXISTS uq_topics_event_title
  ON topics (event_id, title);
-- Global topics (event_id IS NULL) must still be unique by title.
CREATE UNIQUE INDEX IF NOT EXISTS uq_topics_global_title
  ON topics (title)
  WHERE event_id IS NULL;

-- ============================================================
-- 5.2  users.role CHECK added in CREATE TABLE (006 added it via ALTER only).
-- Re-drop and re-add so the constraint is authoritative regardless of apply order.
-- ============================================================
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('USER', 'PARTICIPANT', 'VOLUNTEER'));

-- ============================================================
-- 10.2  member_payments.payment_type NOT NULL with default applied atomically.
-- In 006, the column was added nullable then backfilled then set NOT NULL.
-- On a live DB that received inserts during the window, rows with NULL
-- payment_type may exist. Backfill any remaining NULLs before enforcing.
-- ============================================================
UPDATE member_payments SET payment_type = 'SOLO' WHERE payment_type IS NULL;
ALTER TABLE member_payments ALTER COLUMN payment_type SET NOT NULL;
ALTER TABLE member_payments ALTER COLUMN payment_type SET DEFAULT 'SOLO';

-- ============================================================
-- 11.3 / 14.2  topics missing updated_at trigger
-- Every other table has this trigger; topics was overlooked.
-- ============================================================
DROP TRIGGER IF EXISTS trg_topics_updated_at ON topics;
CREATE TRIGGER trg_topics_updated_at
BEFORE UPDATE ON topics
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

-- ============================================================
-- 11.4  audit_logs.actor_source column
-- Distinguishes Django-originated writes ('DJANGO') from DB-trigger
-- audit rows ('SESSION') so admin UIs can filter meaningfully.
-- ============================================================
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS actor_source varchar(20) NOT NULL DEFAULT 'UNKNOWN';
-- Back-fill rows that were written before this migration.
UPDATE audit_logs SET actor_source = 'UNKNOWN' WHERE actor_source = 'UNKNOWN';
ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_actor_source_check;
ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_actor_source_check
  CHECK (actor_source IN ('DJANGO', 'SESSION', 'TRIGGER', 'UNKNOWN'));

-- ============================================================
-- 12.1  notifications missing updated_at column
-- Needed to track when is_read was toggled.
-- ============================================================
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
DROP TRIGGER IF EXISTS trg_notifications_updated_at ON notifications;
CREATE TRIGGER trg_notifications_updated_at
BEFORE UPDATE ON notifications
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

-- ============================================================
-- 12.2  certificates missing updated_at column
-- Needed for administrative correction trail.
-- ============================================================
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
DROP TRIGGER IF EXISTS trg_certificates_updated_at ON certificates;
CREATE TRIGGER trg_certificates_updated_at
BEFORE UPDATE ON certificates
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

-- ============================================================
-- 11.2 / GUC bypass note
-- invictoria_is_maintenance_write() already returns false when
-- invictoria_maintainer role does not exist. No schema change needed;
-- the fix is documented here for the record.
-- Recommendation: restrict superuser access to production DB and
-- audit all sessions with SET app.invictoria_system_write = 'on'.
-- ============================================================
COMMENT ON FUNCTION invictoria_is_maintenance_write() IS
  'Returns true only for invictoria_maintainer role members that explicitly '
  'set app.invictoria_system_write=on. Superusers bypass this check; '
  'restrict superuser access to production. (audit 11.2)';

-- ============================================================
-- 10.1 / 5.3  events.currency CHECK for ISO 4217 3-letter codes
-- Prevents garbage currency values from propagating to payment_config.
-- ============================================================
ALTER TABLE events DROP CONSTRAINT IF EXISTS events_currency_check;
ALTER TABLE events ADD CONSTRAINT events_currency_check
  CHECK (currency ~ '^[A-Z]{3}$');

-- Done.

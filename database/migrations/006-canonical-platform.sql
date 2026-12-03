-- Canonical platform migration — project-owner-approved via CR-002/003/004.
-- PostgreSQL 15+. Apply after the owner schema files and before 007-indexes.sql.
-- Non-destructive: no DROP TABLE/DELETE. Legacy files are documented, not applied.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Migration/seed writes are explicitly marked so that the enforcement
-- triggers installed at the end of this file do not block historical rows.
-- Only sessions that are members of invictoria_maintainer may set this flag;
-- the application role is never a member.
SET app.invictoria_system_write = 'on';

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION invictoria_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- Users and admins
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL,
  full_name varchar(120) NOT NULL,
  usn varchar(20) NOT NULL,
  department varchar(80) NOT NULL,
  contact_number varchar(15) NOT NULL,
  password_hash text NOT NULL,
  role varchar(20) NOT NULL DEFAULT 'USER',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Guarded additions for databases created from the legacy 001-core.sql track.
-- Every canonical column is added here so CREATE TABLE IF NOT EXISTS in an
-- earlier (legacy) file can never leave a half-canonical table behind.
ALTER TABLE users ADD COLUMN IF NOT EXISTS email varchar(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name varchar(120);
ALTER TABLE users ADD COLUMN IF NOT EXISTS usn varchar(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS department varchar(80);
ALTER TABLE users ADD COLUMN IF NOT EXISTS contact_number varchar(15);
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS role varchar(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active boolean;
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at timestamptz;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'users'
      AND column_name = 'role'
      AND udt_name NOT IN ('varchar', 'text')
  ) THEN
    ALTER TABLE users ALTER COLUMN role TYPE varchar(20) USING role::text;
  END IF;
END $$;

UPDATE users SET full_name = split_part(email, '@', 1) WHERE full_name IS NULL;
UPDATE users SET usn = 'LEGACY-' || substr(id::text, 1, 8) WHERE usn IS NULL;
UPDATE users SET department = 'UNKNOWN' WHERE department IS NULL;
UPDATE users SET contact_number = '0000000000' WHERE contact_number IS NULL;
UPDATE users SET password_hash = '' WHERE password_hash IS NULL;
UPDATE users SET role = 'USER' WHERE role IS NULL;
UPDATE users SET is_active = true WHERE is_active IS NULL;
UPDATE users SET created_at = now() WHERE created_at IS NULL;
UPDATE users SET updated_at = now() WHERE updated_at IS NULL;

-- Legacy enum values are not canonical roles. Map them before re-adding the
-- role CHECK, and lock out accounts with an empty/legacy hash instead of
-- inserting a usable or blank credential.
UPDATE users SET role = 'PARTICIPANT' WHERE role IN ('TEAM_USER', 'USER_LEGACY');
UPDATE users SET role = 'VOLUNTEER' WHERE role = 'ADMIN';
UPDATE users SET password_hash = '!' WHERE btrim(password_hash) = '';

ALTER TABLE users ALTER COLUMN role SET DEFAULT 'USER';
ALTER TABLE users ALTER COLUMN is_active SET DEFAULT true;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('USER', 'PARTICIPANT', 'VOLUNTEER'));
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_password_hash_not_blank;
ALTER TABLE users ADD CONSTRAINT users_password_hash_not_blank
  CHECK (btrim(password_hash) <> '');
ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email ON users (lower(btrim(email)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_usn ON users (upper(btrim(usn)));
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

CREATE TABLE IF NOT EXISTS admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL,
  password_hash text NOT NULL,
  full_name varchar(120),
  role varchar(20) NOT NULL DEFAULT 'ADMIN',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admins ADD COLUMN IF NOT EXISTS email varchar(255);
ALTER TABLE admins ADD COLUMN IF NOT EXISTS password_hash text;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS full_name varchar(120);
ALTER TABLE admins ADD COLUMN IF NOT EXISTS is_active boolean;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS updated_at timestamptz;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS role varchar(20);
UPDATE admins SET email = 'admin-' || substr(id::text, 1, 8) || '@invictoria.invalid' WHERE email IS NULL;
UPDATE admins SET role = 'ADMIN' WHERE role IS NULL;
UPDATE admins SET is_active = true WHERE is_active IS NULL;
UPDATE admins SET created_at = now() WHERE created_at IS NULL;
UPDATE admins SET updated_at = now() WHERE updated_at IS NULL;
UPDATE admins SET password_hash = '!' WHERE password_hash IS NULL OR btrim(password_hash) = '';
ALTER TABLE admins ALTER COLUMN email SET NOT NULL;
ALTER TABLE admins ALTER COLUMN password_hash SET NOT NULL;
ALTER TABLE admins ALTER COLUMN role SET DEFAULT 'ADMIN';
ALTER TABLE admins DROP CONSTRAINT IF EXISTS admins_role_check;
ALTER TABLE admins ADD CONSTRAINT admins_role_check
  CHECK (role IN ('ADMIN', 'SUPER_ADMIN'));
ALTER TABLE admins DROP CONSTRAINT IF EXISTS admins_password_hash_not_blank;
ALTER TABLE admins ADD CONSTRAINT admins_password_hash_not_blank
  CHECK (btrim(password_hash) <> '');

CREATE UNIQUE INDEX IF NOT EXISTS uq_admins_email ON admins (lower(btrim(email)));

-- ---------------------------------------------------------------------------
-- Events
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(180) NOT NULL,
  description text,
  venue varchar(200),
  starts_at timestamptz,
  ends_at timestamptz,
  registration_closes_at timestamptz,
  is_completed boolean NOT NULL DEFAULT false,
  currency varchar(3) NOT NULL DEFAULT 'INR',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE events ADD COLUMN IF NOT EXISTS title varchar(180);
ALTER TABLE events ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS venue varchar(200);
ALTER TABLE events ADD COLUMN IF NOT EXISTS starts_at timestamptz;
ALTER TABLE events ADD COLUMN IF NOT EXISTS ends_at timestamptz;
ALTER TABLE events ADD COLUMN IF NOT EXISTS registration_closes_at timestamptz;
ALTER TABLE events ADD COLUMN IF NOT EXISTS is_completed boolean;
ALTER TABLE events ADD COLUMN IF NOT EXISTS currency varchar(3);
ALTER TABLE events ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE events ADD COLUMN IF NOT EXISTS updated_at timestamptz;
UPDATE events SET title = 'Untitled event' WHERE title IS NULL;
UPDATE events SET is_completed = false WHERE is_completed IS NULL;
UPDATE events SET currency = 'INR' WHERE currency IS NULL;
UPDATE events SET created_at = now() WHERE created_at IS NULL;
UPDATE events SET updated_at = now() WHERE updated_at IS NULL;

ALTER TABLE events DROP CONSTRAINT IF EXISTS events_date_order_check;
ALTER TABLE events ADD CONSTRAINT events_date_order_check
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at);
ALTER TABLE events DROP CONSTRAINT IF EXISTS events_registration_deadline_check;
ALTER TABLE events ADD CONSTRAINT events_registration_deadline_check
  CHECK (
    registration_closes_at IS NULL OR starts_at IS NULL
    OR registration_closes_at <= starts_at
  );

CREATE INDEX IF NOT EXISTS idx_events_timing ON events (starts_at, ends_at, is_completed);

DROP TRIGGER IF EXISTS trg_events_updated_at ON events;
CREATE TRIGGER trg_events_updated_at
BEFORE UPDATE ON events
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

-- ---------------------------------------------------------------------------
-- Teams: strict 2-member model
-- ---------------------------------------------------------------------------

ALTER TABLE teams ADD COLUMN IF NOT EXISTS id uuid;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS event_id uuid;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS name varchar(150);
ALTER TABLE teams ADD COLUMN IF NOT EXISTS institution varchar(200);
ALTER TABLE teams ADD COLUMN IF NOT EXISTS team_size smallint;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS leader_id uuid;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS member_2_id uuid;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS assigned_volunteer_id uuid;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS approval_status approval_status;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS reviewed_by uuid;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS updated_at timestamptz;

-- Legacy partially-applied databases still have teams.team_name; a fresh
-- canonical database does not. Guard the back-fill so the migration is safe
-- on both.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'teams'
      AND column_name = 'team_name'
  ) THEN
    UPDATE teams SET name = team_name WHERE name IS NULL AND team_name IS NOT NULL;
  END IF;
END $$;
UPDATE teams SET institution = 'UNKNOWN' WHERE institution IS NULL;
UPDATE teams SET team_size = 1 WHERE team_size IS NULL;
UPDATE teams SET approval_status = 'PENDING' WHERE approval_status IS NULL;
UPDATE teams SET created_at = now() WHERE created_at IS NULL;
UPDATE teams SET updated_at = now() WHERE updated_at IS NULL;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM teams WHERE name IS NULL) THEN
    ALTER TABLE teams ALTER COLUMN name SET NOT NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'teams_event_id_fkey'
  ) THEN
    ALTER TABLE teams ADD CONSTRAINT teams_event_id_fkey
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'teams_leader_id_fkey'
  ) THEN
    ALTER TABLE teams ADD CONSTRAINT teams_leader_id_fkey
      FOREIGN KEY (leader_id) REFERENCES users(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'teams_member_2_id_fkey'
  ) THEN
    ALTER TABLE teams ADD CONSTRAINT teams_member_2_id_fkey
      FOREIGN KEY (member_2_id) REFERENCES users(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'teams_assigned_volunteer_id_fkey'
  ) THEN
    ALTER TABLE teams ADD CONSTRAINT teams_assigned_volunteer_id_fkey
      FOREIGN KEY (assigned_volunteer_id) REFERENCES users(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Remove the legacy global team-name uniqueness only; event-scoped uniqueness
-- is added below. This does not delete any rows.
DO $$
DECLARE c_name text;
BEGIN
  SELECT conname INTO c_name
  FROM pg_constraint
  WHERE conrelid = 'teams'::regclass
    AND contype = 'u'
    AND conkey = ARRAY[
      (SELECT attnum FROM pg_attribute
       WHERE attrelid = 'teams'::regclass
         AND attname = 'name'
         AND NOT attisdropped)
    ]::smallint[]
  LIMIT 1;

  IF c_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE teams DROP CONSTRAINT %I', c_name);
  END IF;
END $$;

DROP INDEX IF EXISTS teams_name_key;

-- Composite/unique keys make the "one team per user per event" rule race-safe;
-- advisory triggers alone cannot serialize concurrent INSERTs.
CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_id_event ON teams (id, event_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_event_leader
  ON teams (event_id, leader_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_event_member_2
  ON teams (event_id, member_2_id) WHERE member_2_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_event_name
  ON teams (event_id, lower(btrim(name)));
CREATE INDEX IF NOT EXISTS idx_teams_event_approval
  ON teams (event_id, approval_status);
CREATE INDEX IF NOT EXISTS idx_teams_volunteer
  ON teams (assigned_volunteer_id);

-- Normalize legacy rows before adding the coupled CHECK.
UPDATE teams SET team_size = CASE WHEN member_2_id IS NULL THEN 1 ELSE 2 END;

ALTER TABLE teams DROP CONSTRAINT IF EXISTS teams_strict_two_check;
ALTER TABLE teams ADD CONSTRAINT teams_strict_two_check
  CHECK (
    team_size BETWEEN 1 AND 2
    AND team_size = CASE WHEN member_2_id IS NULL THEN 1 ELSE 2 END
  );

ALTER TABLE teams DROP CONSTRAINT IF EXISTS teams_members_distinct_check;
ALTER TABLE teams ADD CONSTRAINT teams_members_distinct_check
  CHECK (member_2_id IS NULL OR member_2_id <> leader_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM teams) THEN
    ALTER TABLE teams ALTER COLUMN event_id SET NOT NULL;
    ALTER TABLE teams ALTER COLUMN leader_id SET NOT NULL;
  END IF;
END $$;

-- Server-time registration lock. Registration and roster changes close at the
-- earlier of registration_closes_at and starts_at, and never after completion.
CREATE OR REPLACE FUNCTION invictoria_assert_registration_open(p_event_id uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_closes timestamptz;
  v_starts timestamptz;
  v_completed boolean;
  v_deadline timestamptz;
BEGIN
  IF p_event_id IS NULL THEN
    RAISE EXCEPTION 'Team changes require an event';
  END IF;

  SELECT registration_closes_at, starts_at, is_completed
  INTO v_closes, v_starts, v_completed
  FROM events
  WHERE id = p_event_id
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown event %', p_event_id;
  END IF;
  IF v_completed THEN
    RAISE EXCEPTION 'Registration is closed: event is completed';
  END IF;

  v_deadline := least(coalesce(v_closes, v_starts), coalesce(v_starts, v_closes));
  IF v_deadline IS NULL THEN
    RAISE EXCEPTION 'Registration window is not configured for this event';
  END IF;
  IF now() >= v_deadline THEN
    RAISE EXCEPTION 'Registration window has closed';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION invictoria_enforce_one_team_membership()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_uid uuid;
  v_role varchar(20);
  v_admin_active boolean;
BEGIN
  IF invictoria_is_maintenance_write() THEN
    RETURN NEW;
  END IF;

  -- Lock both member rows in a stable order. Without this, two concurrent
  -- transactions can both pass the existence checks and create two teams.
  FOR v_uid IN
    SELECT id FROM users
    WHERE id IN (NEW.leader_id, NEW.member_2_id)
    ORDER BY id
    FOR UPDATE
  LOOP
    NULL;
  END LOOP;

  IF NEW.leader_id IS NULL THEN
    RAISE EXCEPTION 'Team must have a leader';
  END IF;

  IF NEW.member_2_id IS NOT NULL AND NEW.member_2_id = NEW.leader_id THEN
    RAISE EXCEPTION 'Leader and member 2 must be different users';
  END IF;

  -- Volunteers are officials, never competitors.
  SELECT role INTO v_role FROM users WHERE id = NEW.leader_id;
  IF v_role IS DISTINCT FROM 'PARTICIPANT' AND v_role IS DISTINCT FROM 'USER' THEN
    RAISE EXCEPTION 'Team leader must be a participant';
  END IF;
  IF NEW.member_2_id IS NOT NULL THEN
    SELECT role INTO v_role FROM users WHERE id = NEW.member_2_id;
    IF v_role IS DISTINCT FROM 'PARTICIPANT' AND v_role IS DISTINCT FROM 'USER' THEN
      RAISE EXCEPTION 'Team member must be a participant';
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM teams t
    WHERE t.id <> NEW.id
      AND t.event_id = NEW.event_id
      AND (t.leader_id = NEW.leader_id OR t.member_2_id = NEW.leader_id)
  ) THEN
    RAISE EXCEPTION 'User is already a member of another team for this event';
  END IF;

  IF NEW.member_2_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM teams t
    WHERE t.id <> NEW.id
      AND t.event_id = NEW.event_id
      AND (t.leader_id = NEW.member_2_id OR t.member_2_id = NEW.member_2_id)
  ) THEN
    RAISE EXCEPTION 'User is already a member of another team for this event';
  END IF;

  -- Registration lock also covers roster edits, not just initial creation.
  IF TG_OP = 'INSERT' THEN
    PERFORM invictoria_assert_registration_open(NEW.event_id);
  ELSIF NEW.event_id IS DISTINCT FROM OLD.event_id
     OR NEW.leader_id IS DISTINCT FROM OLD.leader_id
     OR NEW.member_2_id IS DISTINCT FROM OLD.member_2_id
     OR NEW.team_size IS DISTINCT FROM OLD.team_size THEN
    PERFORM invictoria_assert_registration_open(NEW.event_id);
  END IF;

  -- team_size can never be decoupled from the actual member count.
  NEW.team_size := CASE WHEN NEW.member_2_id IS NULL THEN 1 ELSE 2 END;

  IF NEW.assigned_volunteer_id IS NOT NULL THEN
    IF NEW.assigned_volunteer_id IN (NEW.leader_id, NEW.member_2_id) THEN
      RAISE EXCEPTION 'A team member cannot be the assigned volunteer';
    END IF;
    SELECT role INTO v_role FROM users WHERE id = NEW.assigned_volunteer_id;
    IF v_role IS DISTINCT FROM 'VOLUNTEER' THEN
      RAISE EXCEPTION 'Assigned volunteer must have the VOLUNTEER role';
    END IF;
  END IF;

  -- Approval/rejection is an admin act with a real, active admin reviewer.
  IF TG_OP = 'UPDATE'
     AND NEW.approval_status IS DISTINCT FROM OLD.approval_status
     AND NEW.approval_status IN ('APPROVED', 'REJECTED') THEN
    SELECT a.is_active INTO v_admin_active
    FROM admins a WHERE a.id = NEW.reviewed_by;
    IF v_admin_active IS NOT true THEN
      RAISE EXCEPTION 'Team review requires an active admin reviewer';
    END IF;
    NEW.reviewed_at := now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_teams_one_membership ON teams;
CREATE TRIGGER trg_teams_one_membership
BEFORE INSERT OR UPDATE ON teams
FOR EACH ROW EXECUTE FUNCTION invictoria_enforce_one_team_membership();

-- ---------------------------------------------------------------------------
-- Team join requests
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS team_join_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  event_id uuid REFERENCES events(id) ON DELETE CASCADE,
  requester_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status varchar(20) NOT NULL DEFAULT 'PENDING',
  reviewed_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  accepted_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE team_join_requests ADD COLUMN IF NOT EXISTS id uuid;
ALTER TABLE team_join_requests ADD COLUMN IF NOT EXISTS team_id uuid;
ALTER TABLE team_join_requests ADD COLUMN IF NOT EXISTS event_id uuid;
ALTER TABLE team_join_requests ADD COLUMN IF NOT EXISTS requester_id uuid;
ALTER TABLE team_join_requests ADD COLUMN IF NOT EXISTS status varchar(20);
ALTER TABLE team_join_requests ADD COLUMN IF NOT EXISTS reviewed_by_user_id uuid;
ALTER TABLE team_join_requests ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
ALTER TABLE team_join_requests ADD COLUMN IF NOT EXISTS accepted_at timestamptz;
ALTER TABLE team_join_requests ADD COLUMN IF NOT EXISTS rejection_reason text;
ALTER TABLE team_join_requests ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE team_join_requests ADD COLUMN IF NOT EXISTS updated_at timestamptz;

-- Legacy rows had a nullable event_id; derive it from the team before making
-- it mandatory. Cross-event requests are impossible once the composite FK is
-- in place.
UPDATE team_join_requests jr
SET event_id = t.event_id
FROM teams t
WHERE jr.team_id = t.id AND jr.event_id IS NULL;
UPDATE team_join_requests SET status = 'PENDING' WHERE status IS NULL;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM team_join_requests WHERE event_id IS NULL) THEN
    ALTER TABLE team_join_requests ALTER COLUMN event_id SET NOT NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'team_join_requests_team_event_fkey'
  ) THEN
    ALTER TABLE team_join_requests ADD CONSTRAINT team_join_requests_team_event_fkey
      FOREIGN KEY (team_id, event_id) REFERENCES teams (id, event_id) ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE team_join_requests DROP CONSTRAINT IF EXISTS team_join_requests_status_check;
ALTER TABLE team_join_requests ADD CONSTRAINT team_join_requests_status_check
  CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED'));
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM team_join_requests WHERE status IS NULL) THEN
    ALTER TABLE team_join_requests ALTER COLUMN status SET NOT NULL;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_one_pending_request_per_user_team
  ON team_join_requests (team_id, requester_id)
  WHERE status = 'PENDING';
CREATE INDEX IF NOT EXISTS idx_join_requests_team_status
  ON team_join_requests (team_id, status);
CREATE INDEX IF NOT EXISTS idx_join_requests_event_status
  ON team_join_requests (event_id, status);
CREATE INDEX IF NOT EXISTS idx_join_requests_requester
  ON team_join_requests (requester_id, status);

DROP TRIGGER IF EXISTS trg_join_requests_updated_at ON team_join_requests;
CREATE TRIGGER trg_join_requests_updated_at
BEFORE UPDATE ON team_join_requests
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

CREATE OR REPLACE FUNCTION invictoria_enforce_join_request_invariants()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_member_2 uuid;
  v_team_event uuid;
  v_role varchar(20);
  v_check_eligibility boolean;
BEGIN
  IF invictoria_is_maintenance_write() THEN
    RETURN NEW;
  END IF;

  SELECT member_2_id, event_id
  INTO v_member_2, v_team_event
  FROM teams
  WHERE id = NEW.team_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown team %', NEW.team_id;
  END IF;
  IF NEW.event_id IS DISTINCT FROM v_team_event THEN
    RAISE EXCEPTION 'Join request event does not match the team event';
  END IF;

  -- Enforce team capacity, requester role, and single-team membership only
  -- when creating a request or accepting one. Rejecting pending requests (e.g.
  -- competing requests after acceptance) and metadata updates on already-
  -- reviewed rows must not fail because teams.member_2_id is now populated.
  v_check_eligibility := (TG_OP = 'INSERT')
    OR (NEW.status = 'ACCEPTED' AND OLD.status IS DISTINCT FROM NEW.status);

  IF v_check_eligibility THEN
    IF v_member_2 IS NOT NULL THEN
      RAISE EXCEPTION 'Team already has 2 members';
    END IF;

    -- Only participants may join; the role-conflict rule forbids volunteers.
    SELECT role INTO v_role FROM users WHERE id = NEW.requester_id;
    IF v_role IS DISTINCT FROM 'PARTICIPANT' AND v_role IS DISTINCT FROM 'USER' THEN
      RAISE EXCEPTION 'Only participants may submit join requests';
    END IF;

    IF EXISTS (
      SELECT 1 FROM teams t
      WHERE t.event_id = v_team_event
        AND (t.leader_id = NEW.requester_id OR t.member_2_id = NEW.requester_id)
    ) THEN
      RAISE EXCEPTION 'Requester is already a member of a team for this event';
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    PERFORM invictoria_assert_registration_open(v_team_event);
    -- Rejected requesters get a cooldown instead of unlimited notification spam.
    IF EXISTS (
      SELECT 1 FROM team_join_requests
      WHERE team_id = NEW.team_id
        AND requester_id = NEW.requester_id
        AND status = 'REJECTED'
        AND now() < updated_at + interval '24 hours'
    ) THEN
      RAISE EXCEPTION 'Rejected join requests have a 24 hour cooldown';
    END IF;
    NEW.status := 'PENDING';
    NEW.reviewed_by_user_id := NULL;
    NEW.reviewed_at := NULL;
    NEW.accepted_at := NULL;
  ELSE
    -- Legal state machine only: PENDING -> ACCEPTED|REJECTED.
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF OLD.status <> 'PENDING' OR NEW.status NOT IN ('ACCEPTED', 'REJECTED') THEN
        RAISE EXCEPTION 'Illegal join request transition: % -> %', OLD.status, NEW.status;
      END IF;
      IF NEW.status = 'ACCEPTED' THEN
        PERFORM invictoria_assert_registration_open(v_team_event);
      END IF;
      NEW.reviewed_by_user_id := invictoria_actor_user_id();
      NEW.reviewed_at := now();
      NEW.accepted_at := CASE WHEN NEW.status = 'ACCEPTED' THEN now() ELSE NULL END;
    ELSE
      -- Server-owned timestamps/actor can never be backdated by a client.
      NEW.reviewed_at := OLD.reviewed_at;
      NEW.accepted_at := OLD.accepted_at;
      NEW.reviewed_by_user_id := OLD.reviewed_by_user_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_join_requests_not_full ON team_join_requests;
CREATE TRIGGER trg_join_requests_not_full
BEFORE INSERT OR UPDATE ON team_join_requests
FOR EACH ROW EXECUTE FUNCTION invictoria_enforce_join_request_invariants();

CREATE OR REPLACE FUNCTION invictoria_accept_join_request()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_member_2 uuid;
  v_event_id uuid;
BEGIN
  IF NEW.status <> 'ACCEPTED' OR OLD.status = 'ACCEPTED' THEN
    RETURN NEW;
  END IF;

  IF invictoria_is_maintenance_write() THEN
    RETURN NEW;
  END IF;

  SELECT member_2_id, event_id
  INTO v_member_2, v_event_id
  FROM teams
  WHERE id = NEW.team_id
  FOR UPDATE;

  -- Lock the requester as well: two concurrent accepts on different teams
  -- must not let one requester join both.
  PERFORM 1 FROM users WHERE id = NEW.requester_id FOR UPDATE;

  IF v_member_2 IS NOT NULL THEN
    RAISE EXCEPTION 'Team already has 2 members';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM teams t
    WHERE t.id <> NEW.team_id
      AND t.event_id = v_event_id
      AND (t.leader_id = NEW.requester_id OR t.member_2_id = NEW.requester_id)
  ) THEN
    RAISE EXCEPTION 'Requester is already a member of another team for this event';
  END IF;

  UPDATE teams
  SET member_2_id = NEW.requester_id,
      team_size = 2
  WHERE id = NEW.team_id;

  UPDATE team_join_requests
  SET status = 'REJECTED',
      reviewed_at = now(),
      reviewed_by_user_id = coalesce(invictoria_actor_user_id(), reviewed_by_user_id),
      rejection_reason = 'Another request was accepted',
      updated_at = now()
  WHERE event_id = v_event_id
    AND id <> NEW.id
    AND status = 'PENDING'
    AND (requester_id = NEW.requester_id OR team_id = NEW.team_id);

  -- AFTER triggers cannot persist changes made to NEW; only patch timestamps
  -- if the BEFORE UPDATE trigger left either null.
  IF NEW.reviewed_at IS NULL OR NEW.accepted_at IS NULL THEN
    UPDATE team_join_requests
    SET reviewed_at = coalesce(reviewed_at, now()),
        accepted_at = coalesce(accepted_at, now()),
        updated_at = now()
    WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_join_requests_accept ON team_join_requests;
CREATE TRIGGER trg_join_requests_accept
AFTER UPDATE OF status ON team_join_requests
FOR EACH ROW
WHEN (NEW.status = 'ACCEPTED' AND OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION invictoria_accept_join_request();

-- ---------------------------------------------------------------------------
-- Manual payments
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS payment_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  payment_type varchar(20) NOT NULL,
  amount_paise integer NOT NULL CHECK (amount_paise > 0),
  currency varchar(3) NOT NULL DEFAULT 'INR',
  qr_image_path text,
  payee_upi_id varchar(120),
  payee_name varchar(120),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE payment_config ADD COLUMN IF NOT EXISTS id uuid;
ALTER TABLE payment_config ADD COLUMN IF NOT EXISTS event_id uuid;
ALTER TABLE payment_config ADD COLUMN IF NOT EXISTS payment_type varchar(20);
ALTER TABLE payment_config ADD COLUMN IF NOT EXISTS amount_paise integer;
ALTER TABLE payment_config ADD COLUMN IF NOT EXISTS currency varchar(3);
ALTER TABLE payment_config ADD COLUMN IF NOT EXISTS qr_image_path text;
ALTER TABLE payment_config ADD COLUMN IF NOT EXISTS payee_upi_id varchar(120);
ALTER TABLE payment_config ADD COLUMN IF NOT EXISTS payee_name varchar(120);
ALTER TABLE payment_config ADD COLUMN IF NOT EXISTS is_active boolean;
ALTER TABLE payment_config ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE payment_config ADD COLUMN IF NOT EXISTS updated_at timestamptz;
UPDATE payment_config SET currency = 'INR' WHERE currency IS NULL;
UPDATE payment_config SET is_active = true WHERE is_active IS NULL;

ALTER TABLE payment_config DROP CONSTRAINT IF EXISTS payment_config_type_check;
ALTER TABLE payment_config ADD CONSTRAINT payment_config_type_check
  CHECK (payment_type IN ('SOLO', 'PAIR_TOTAL', 'JOINER'));

CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_config_event_type
  ON payment_config (event_id, payment_type);

DROP TRIGGER IF EXISTS trg_payment_config_updated_at ON payment_config;
CREATE TRIGGER trg_payment_config_updated_at
BEFORE UPDATE ON payment_config
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

CREATE OR REPLACE FUNCTION invictoria_seed_payment_config()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  INSERT INTO payment_config (event_id, payment_type, amount_paise, currency)
  VALUES
    (NEW.id, 'SOLO', 5000, NEW.currency),
    (NEW.id, 'PAIR_TOTAL', 10000, NEW.currency),
    (NEW.id, 'JOINER', 5000, NEW.currency)
  ON CONFLICT (event_id, payment_type) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_events_seed_payment_config ON events;
CREATE TRIGGER trg_events_seed_payment_config
AFTER INSERT ON events
FOR EACH ROW EXECUTE FUNCTION invictoria_seed_payment_config();

CREATE TABLE IF NOT EXISTS member_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  amount_paise integer NOT NULL CHECK (amount_paise > 0),
  currency varchar(3) NOT NULL DEFAULT 'INR',
  status varchar(20) NOT NULL DEFAULT 'NOT_SUBMITTED',
  proof_path text,
  payment_reference varchar(120),
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by_admin_id uuid REFERENCES admins(id) ON DELETE SET NULL,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- payment_type identifies the obligation represented by the row. For a pair,
-- both member rows are VERIFIED from one leader PAIR_TOTAL proof; the proof is
-- copied to both rows and proof_owner_user_id records who uploaded it.
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS id uuid;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS event_id uuid;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS team_id uuid;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS amount_paise integer;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS currency varchar(3);
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS status varchar(20);
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS proof_path text;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS payment_reference varchar(120);
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS submitted_at timestamptz;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS reviewed_by_admin_id uuid;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS rejection_reason text;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS updated_at timestamptz;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS payment_type varchar(20);
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS proof_amount_paise integer;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS proof_owner_user_id uuid;

UPDATE member_payments SET payment_type = 'SOLO' WHERE payment_type IS NULL;
UPDATE member_payments SET proof_amount_paise = amount_paise
  WHERE proof_amount_paise IS NULL;
UPDATE member_payments SET proof_owner_user_id = user_id
  WHERE proof_owner_user_id IS NULL;
UPDATE member_payments SET status = 'NOT_SUBMITTED' WHERE status IS NULL;

ALTER TABLE member_payments ALTER COLUMN payment_type SET DEFAULT 'SOLO';
ALTER TABLE member_payments ALTER COLUMN payment_type SET NOT NULL;
ALTER TABLE member_payments ALTER COLUMN proof_amount_paise SET NOT NULL;
ALTER TABLE member_payments ALTER COLUMN proof_owner_user_id SET NOT NULL;
ALTER TABLE member_payments ALTER COLUMN status SET NOT NULL;

ALTER TABLE member_payments DROP CONSTRAINT IF EXISTS member_payments_proof_amount_check;
ALTER TABLE member_payments ADD CONSTRAINT member_payments_proof_amount_check
  CHECK (proof_amount_paise > 0);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'member_payments_proof_owner_fkey'
  ) THEN
    ALTER TABLE member_payments ADD CONSTRAINT member_payments_proof_owner_fkey
      FOREIGN KEY (proof_owner_user_id) REFERENCES users(id) ON DELETE RESTRICT;
  END IF;
END $$;

ALTER TABLE member_payments DROP CONSTRAINT IF EXISTS member_payments_payment_type_check;
ALTER TABLE member_payments ADD CONSTRAINT member_payments_payment_type_check
  CHECK (payment_type IN ('SOLO', 'PAIR_TOTAL', 'JOINER'));

ALTER TABLE member_payments DROP CONSTRAINT IF EXISTS member_payments_status_check;
ALTER TABLE member_payments ADD CONSTRAINT member_payments_status_check
  CHECK (status IN ('NOT_SUBMITTED', 'SUBMITTED', 'VERIFIED', 'REJECTED'));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'member_payments_event_id_fkey'
  ) THEN
    ALTER TABLE member_payments ADD CONSTRAINT member_payments_event_id_fkey
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'member_payments_team_id_fkey'
  ) THEN
    ALTER TABLE member_payments ADD CONSTRAINT member_payments_team_id_fkey
      FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'member_payments_user_id_fkey'
  ) THEN
    ALTER TABLE member_payments ADD CONSTRAINT member_payments_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT;
  END IF;
END $$;

-- A REJECTED proof is not "active"; leaving it in this index trapped users in
-- a resubmission loop because a second row could not be created.
DROP INDEX IF EXISTS uq_one_active_member_payment;
CREATE UNIQUE INDEX uq_one_active_member_payment
  ON member_payments (event_id, user_id)
  WHERE status IN ('SUBMITTED', 'VERIFIED');
-- A leader's PAIR_TOTAL proof is legitimately carried onto the partner's
-- JOINER row by invictoria_share_pair_proof(), so the same reference appears
-- on two rows of one team by design. References stay unique among the
-- proof-owning rows (everything except JOINER). DROP first so databases that
-- already created the old definition are corrected on re-run.
DROP INDEX IF EXISTS uq_member_payments_reference;
CREATE UNIQUE INDEX uq_member_payments_reference
  ON member_payments (lower(btrim(payment_reference)))
  WHERE payment_reference IS NOT NULL AND payment_type <> 'JOINER';
CREATE INDEX IF NOT EXISTS idx_member_payments_team_status
  ON member_payments (team_id, status);
CREATE INDEX IF NOT EXISTS idx_member_payments_review
  ON member_payments (status, submitted_at);

DROP TRIGGER IF EXISTS trg_member_payments_updated_at ON member_payments;
CREATE TRIGGER trg_member_payments_updated_at
BEFORE UPDATE ON member_payments
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

-- Server-owned amount/currency, membership, state machine and proof rules.
CREATE OR REPLACE FUNCTION invictoria_enforce_payment_invariants()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_team_event uuid;
  v_leader uuid;
  v_member uuid;
  v_amount integer;
  v_expected_proof integer;
  v_currency varchar(3);
  v_admin_active boolean;
  v_trusted_share boolean;
  v_proof_change_allowed boolean := false;
  v_review_change_allowed boolean := false;
BEGIN
  IF invictoria_is_maintenance_write() THEN
    RETURN NEW;
  END IF;

  -- Only invictoria_share_pair_proof() may carry proof fields onto a JOINER
  -- row during a status change.
  v_trusted_share := current_setting('app.invictoria_pair_proof_share', true) = 'on';

  SELECT event_id, leader_id, member_2_id
  INTO v_team_event, v_leader, v_member
  FROM teams WHERE id = NEW.team_id FOR SHARE;

  IF NOT FOUND OR v_team_event IS DISTINCT FROM NEW.event_id THEN
    RAISE EXCEPTION 'Payment must reference a team in the same event';
  END IF;
  IF NEW.user_id IS DISTINCT FROM v_leader
     AND NEW.user_id IS DISTINCT FROM v_member THEN
    RAISE EXCEPTION 'Payment user is not a member of the referenced team';
  END IF;

  -- Amounts and currency come from the server-owned config, never the client.
  SELECT amount_paise, currency INTO v_amount, v_currency
  FROM payment_config
  WHERE event_id = NEW.event_id
    AND payment_type = NEW.payment_type
    AND is_active;
  IF v_amount IS NULL THEN
    RAISE EXCEPTION 'No active payment configuration for %', NEW.payment_type;
  END IF;
  SELECT e.currency INTO STRICT v_currency FROM events e WHERE e.id = NEW.event_id;
  NEW.amount_paise := v_amount;
  NEW.currency := v_currency;

  v_expected_proof := v_amount;
  IF NEW.payment_type = 'JOINER' THEN
    SELECT amount_paise INTO v_expected_proof
    FROM payment_config
    WHERE event_id = NEW.event_id AND payment_type = 'PAIR_TOTAL' AND is_active;
  END IF;
  IF NEW.proof_amount_paise IS DISTINCT FROM v_expected_proof THEN
    RAISE EXCEPTION 'Proof amount % does not match the configured obligation %',
      NEW.proof_amount_paise, v_expected_proof;
  END IF;

  -- One shared proof is owned by the leader; solo proofs by the payer.
  IF NEW.payment_type IN ('PAIR_TOTAL', 'JOINER')
     AND NEW.proof_owner_user_id IS DISTINCT FROM v_leader THEN
    RAISE EXCEPTION 'A pair proof must be owned by the team leader';
  END IF;
  IF NEW.payment_type = 'SOLO'
     AND NEW.proof_owner_user_id IS DISTINCT FROM NEW.user_id THEN
    RAISE EXCEPTION 'A solo proof must be owned by the paying user';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'NOT_SUBMITTED' THEN
      RAISE EXCEPTION 'Payments must be created in NOT_SUBMITTED state';
    END IF;
    NEW.submitted_at := NULL;
    NEW.reviewed_at := NULL;
    NEW.reviewed_by_admin_id := NULL;
    NEW.proof_path := NULL;
    NEW.payment_reference := NULL;
  ELSE
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF OLD.status IN ('NOT_SUBMITTED', 'REJECTED') AND NEW.status = 'SUBMITTED' THEN
        v_proof_change_allowed := true;
      ELSIF OLD.status IN ('SUBMITTED', 'REJECTED') AND NEW.status IN ('VERIFIED', 'REJECTED') THEN
        v_review_change_allowed := true;
      ELSIF v_trusted_share AND NEW.status = 'VERIFIED' THEN
        NULL; -- leader's verified pair proof fills the partner row
      ELSE
        RAISE EXCEPTION 'Illegal payment transition: % -> %', OLD.status, NEW.status;
      END IF;
    END IF;
    IF NOT (v_proof_change_allowed OR v_trusted_share) THEN
      NEW.proof_path := OLD.proof_path;
      NEW.payment_reference := OLD.payment_reference;
      NEW.submitted_at := OLD.submitted_at;
    END IF;
    IF NOT (v_review_change_allowed OR v_trusted_share) THEN
      NEW.reviewed_at := OLD.reviewed_at;
      NEW.reviewed_by_admin_id := OLD.reviewed_by_admin_id;
    END IF;
  END IF;

  IF NEW.status IN ('SUBMITTED', 'VERIFIED') THEN
    IF NEW.proof_path IS NULL OR btrim(NEW.proof_path) = ''
       OR NEW.payment_reference IS NULL OR btrim(NEW.payment_reference) = '' THEN
      RAISE EXCEPTION 'Submitted payments require a proof path and reference';
    END IF;
    NEW.submitted_at := coalesce(NEW.submitted_at, now());
  END IF;

  IF NEW.status IN ('VERIFIED', 'REJECTED') THEN
    SELECT a.is_active INTO v_admin_active
    FROM admins a WHERE a.id = NEW.reviewed_by_admin_id;
    IF v_admin_active IS NOT true THEN
      RAISE EXCEPTION 'Payment review requires an active admin reviewer';
    END IF;
    NEW.reviewed_at := coalesce(NEW.reviewed_at, now());
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_member_payments_invariants ON member_payments;
CREATE TRIGGER trg_member_payments_invariants
BEFORE INSERT OR UPDATE ON member_payments
FOR EACH ROW EXECUTE FUNCTION invictoria_enforce_payment_invariants();

-- Verifying a leader's PAIR_TOTAL proof verifies the partner's JOINER row too.
CREATE OR REPLACE FUNCTION invictoria_share_pair_proof()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF invictoria_is_maintenance_write()
     OR NEW.status IS DISTINCT FROM 'VERIFIED'
     OR OLD.status = 'VERIFIED'
     OR NEW.payment_type <> 'PAIR_TOTAL' THEN
    RETURN NULL;
  END IF;

  -- Mark this write so the BEFORE trigger accepts carried proof fields.
  PERFORM set_config('app.invictoria_pair_proof_share', 'on', true);
  UPDATE member_payments
  SET proof_path = NEW.proof_path,
      payment_reference = NEW.payment_reference,
      proof_amount_paise = NEW.proof_amount_paise,
      proof_owner_user_id = NEW.proof_owner_user_id,
      reviewed_by_admin_id = NEW.reviewed_by_admin_id,
      reviewed_at = now(),
      status = 'VERIFIED'
  WHERE team_id = NEW.team_id
    AND event_id = NEW.event_id
    AND payment_type = 'JOINER'
    AND status <> 'VERIFIED';
  PERFORM set_config('app.invictoria_pair_proof_share', '', true);

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_member_payments_share_pair_proof ON member_payments;
CREATE TRIGGER trg_member_payments_share_pair_proof
AFTER UPDATE OF status ON member_payments
FOR EACH ROW EXECUTE FUNCTION invictoria_share_pair_proof();

-- ---------------------------------------------------------------------------
-- Rounds, criteria, and scores
-- ---------------------------------------------------------------------------

-- Topics belong to an event (legacy topics were global and could be attached
-- to an unrelated round). NULL is allowed only for pre-existing global topics.
ALTER TABLE topics ADD COLUMN IF NOT EXISTS event_id uuid;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'topics_event_id_fkey'
  ) THEN
    ALTER TABLE topics ADD CONSTRAINT topics_event_id_fkey
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_topics_event ON topics (event_id, status);

ALTER TABLE rounds ADD COLUMN IF NOT EXISTS id uuid;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS event_id uuid;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS topic_id uuid;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS name varchar(120);
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS sequence smallint;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS starts_at timestamptz;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS ends_at timestamptz;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS status round_status;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS published_at timestamptz;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS is_scoring_open boolean;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS updated_at timestamptz;
UPDATE rounds SET status = 'DRAFT' WHERE status IS NULL;
UPDATE rounds SET is_scoring_open = false WHERE is_scoring_open IS NULL;
UPDATE rounds SET created_at = now() WHERE created_at IS NULL;
UPDATE rounds SET updated_at = now() WHERE updated_at IS NULL;

ALTER TABLE rounds DROP CONSTRAINT IF EXISTS rounds_date_order_check;
ALTER TABLE rounds ADD CONSTRAINT rounds_date_order_check
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at);
ALTER TABLE rounds DROP CONSTRAINT IF EXISTS rounds_published_at_check;
ALTER TABLE rounds ADD CONSTRAINT rounds_published_at_check
  CHECK (status <> 'PUBLISHED' OR published_at IS NOT NULL);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'rounds_event_id_fkey'
  ) THEN
    ALTER TABLE rounds ADD CONSTRAINT rounds_event_id_fkey
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
  END IF;
END $$;

UPDATE rounds SET is_scoring_open = false WHERE is_scoring_open IS NULL;
ALTER TABLE rounds ALTER COLUMN is_scoring_open SET DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM rounds) THEN
    ALTER TABLE rounds ALTER COLUMN event_id SET NOT NULL;
  END IF;
END $$;

ALTER TABLE rounds DROP CONSTRAINT IF EXISTS rounds_name_key;
ALTER TABLE rounds DROP CONSTRAINT IF EXISTS rounds_sequence_key;
DROP INDEX IF EXISTS rounds_name_key;
DROP INDEX IF EXISTS rounds_sequence_key;

CREATE UNIQUE INDEX IF NOT EXISTS uq_rounds_event_name
  ON rounds (event_id, lower(btrim(name)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_rounds_event_sequence
  ON rounds (event_id, sequence);

CREATE TABLE IF NOT EXISTS round_criteria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id uuid NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  criterion_key varchar(80) NOT NULL,
  label varchar(120) NOT NULL,
  max_score numeric(8,2) NOT NULL CHECK (max_score > 0),
  weight numeric(8,2) NOT NULL DEFAULT 1 CHECK (weight > 0),
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE round_criteria ADD COLUMN IF NOT EXISTS id uuid;
ALTER TABLE round_criteria ADD COLUMN IF NOT EXISTS round_id uuid;
ALTER TABLE round_criteria ADD COLUMN IF NOT EXISTS criterion_key varchar(80);
ALTER TABLE round_criteria ADD COLUMN IF NOT EXISTS label varchar(120);
ALTER TABLE round_criteria ADD COLUMN IF NOT EXISTS max_score numeric(8,2);
ALTER TABLE round_criteria ADD COLUMN IF NOT EXISTS weight numeric(8,2);
ALTER TABLE round_criteria ADD COLUMN IF NOT EXISTS sort_order integer;
ALTER TABLE round_criteria ADD COLUMN IF NOT EXISTS is_active boolean;
UPDATE round_criteria SET weight = 1 WHERE weight IS NULL;
UPDATE round_criteria SET sort_order = 0 WHERE sort_order IS NULL;
UPDATE round_criteria SET is_active = true WHERE is_active IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_round_criteria_id_round
  ON round_criteria (id, round_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_round_criteria_key
  ON round_criteria (round_id, lower(btrim(criterion_key)));
CREATE INDEX IF NOT EXISTS idx_round_criteria_round
  ON round_criteria (round_id, sort_order);

DROP TRIGGER IF EXISTS trg_round_criteria_updated_at ON round_criteria;
CREATE TRIGGER trg_round_criteria_updated_at
BEFORE UPDATE ON round_criteria
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

ALTER TABLE scores ADD COLUMN IF NOT EXISTS id uuid;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS team_id uuid;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS round_id uuid;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS match_id uuid;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS criterion_id uuid;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS points numeric(10,2);
ALTER TABLE scores ADD COLUMN IF NOT EXISTS feedback text;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS awarded_by uuid;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS updated_by_user_id uuid;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS updated_by_admin_id uuid;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS marks integer;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS updated_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'scores_team_id_fkey'
  ) THEN
    ALTER TABLE scores ADD CONSTRAINT scores_team_id_fkey
      FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'scores_round_id_fkey'
  ) THEN
    ALTER TABLE scores ADD CONSTRAINT scores_round_id_fkey
      FOREIGN KEY (round_id) REFERENCES rounds(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'scores_awarded_by_fkey'
  ) THEN
    ALTER TABLE scores ADD CONSTRAINT scores_awarded_by_fkey
      FOREIGN KEY (awarded_by) REFERENCES admins(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'scores_criterion_id_fkey'
  ) THEN
    ALTER TABLE scores ADD CONSTRAINT scores_criterion_id_fkey
      FOREIGN KEY (criterion_id) REFERENCES round_criteria(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'scores_updated_by_user_id_fkey'
  ) THEN
    ALTER TABLE scores ADD CONSTRAINT scores_updated_by_user_id_fkey
      FOREIGN KEY (updated_by_user_id) REFERENCES users(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'scores_updated_by_admin_id_fkey'
  ) THEN
    ALTER TABLE scores ADD CONSTRAINT scores_updated_by_admin_id_fkey
      FOREIGN KEY (updated_by_admin_id) REFERENCES admins(id) ON DELETE SET NULL;
  END IF;
END $$;

UPDATE scores SET points = marks WHERE points IS NULL AND marks IS NOT NULL;
UPDATE scores SET points = 0 WHERE points IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM scores) THEN
    ALTER TABLE scores ALTER COLUMN points SET NOT NULL;
    ALTER TABLE scores ALTER COLUMN criterion_id SET NOT NULL;
  END IF;
END $$;

ALTER TABLE scores DROP CONSTRAINT IF EXISTS scores_points_check;
ALTER TABLE scores ADD CONSTRAINT scores_points_check CHECK (points >= 0);

-- schema/004 may have created a different definition first; make 006 the
-- single authoritative uniqueness rule for scores.
DROP INDEX IF EXISTS uq_scores_canonical;
CREATE UNIQUE INDEX uq_scores_canonical
  ON scores (
    team_id,
    round_id,
    coalesce(match_id, '00000000-0000-0000-0000-000000000000'::uuid),
    criterion_id
  )
  WHERE criterion_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_scores_points_round_team
  ON scores (round_id, team_id);

-- Score rows are only writable inside a published, open scoring window, for a
-- criterion of that round and a team of that event, by an identifiable scorer.
CREATE OR REPLACE FUNCTION invictoria_enforce_score_invariants()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_team_event uuid;
  v_round_event uuid;
  v_round_status text;
  v_scoring_open boolean;
  v_starts timestamptz;
  v_ends timestamptz;
  v_completed boolean;
  v_criterion_round uuid;
  v_max_score numeric(8,2);
  v_criterion_active boolean;
  v_admin_active boolean;
  v_scorer_role varchar(20);
BEGIN
  IF invictoria_is_maintenance_write() THEN
    RETURN NEW;
  END IF;

  SELECT event_id INTO v_team_event FROM teams WHERE id = NEW.team_id;
  SELECT event_id, status::text, is_scoring_open, starts_at, ends_at
  INTO v_round_event, v_round_status, v_scoring_open, v_starts, v_ends
  FROM rounds WHERE id = NEW.round_id;
  SELECT is_completed INTO v_completed FROM events WHERE id = v_round_event;

  IF v_team_event IS NULL OR v_team_event IS DISTINCT FROM v_round_event THEN
    RAISE EXCEPTION 'Score team and round must belong to the same event';
  END IF;

  SELECT round_id, max_score, is_active
  INTO v_criterion_round, v_max_score, v_criterion_active
  FROM round_criteria WHERE id = NEW.criterion_id;

  IF v_criterion_round IS DISTINCT FROM NEW.round_id THEN
    RAISE EXCEPTION 'Criterion does not belong to the scored round';
  END IF;
  IF v_criterion_active IS NOT true THEN
    RAISE EXCEPTION 'Inactive criteria cannot be scored';
  END IF;
  IF NEW.points > v_max_score THEN
    RAISE EXCEPTION 'Points % exceed criterion maximum %', NEW.points, v_max_score;
  END IF;
  IF NEW.match_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM matches m WHERE m.id = NEW.match_id AND m.round_id = NEW.round_id
  ) THEN
    RAISE EXCEPTION 'Match does not belong to the scored round';
  END IF;

  IF v_round_status IS DISTINCT FROM 'PUBLISHED' OR v_scoring_open IS NOT true THEN
    RAISE EXCEPTION 'Scoring is closed for this round';
  END IF;
  IF v_completed IS true OR v_starts IS NULL OR v_ends IS NULL
     OR now() < v_starts OR now() > v_ends THEN
    RAISE EXCEPTION 'Scoring is outside the server-time window';
  END IF;

  IF NEW.awarded_by IS NULL AND NEW.updated_by_admin_id IS NULL
     AND NEW.updated_by_user_id IS NULL THEN
    RAISE EXCEPTION 'Every score must identify its scorer';
  END IF;
  IF NEW.awarded_by IS NOT NULL OR NEW.updated_by_admin_id IS NOT NULL THEN
    SELECT a.is_active INTO v_admin_active FROM admins a
    WHERE a.id = coalesce(NEW.awarded_by, NEW.updated_by_admin_id);
    IF v_admin_active IS NOT true THEN
      RAISE EXCEPTION 'Score reviewer must be an active admin';
    END IF;
  END IF;
  IF NEW.updated_by_user_id IS NOT NULL THEN
    SELECT role INTO v_scorer_role FROM users WHERE id = NEW.updated_by_user_id;
    IF v_scorer_role IS DISTINCT FROM 'VOLUNTEER'
       OR NOT EXISTS (
         SELECT 1 FROM teams t
         WHERE t.id = NEW.team_id AND t.assigned_volunteer_id = NEW.updated_by_user_id
       ) THEN
      RAISE EXCEPTION 'Volunteer scorer must be assigned to the team';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_scores_invariants ON scores;
CREATE TRIGGER trg_scores_invariants
BEFORE INSERT OR UPDATE ON scores
FOR EACH ROW EXECUTE FUNCTION invictoria_enforce_score_invariants();

-- ---------------------------------------------------------------------------
-- Notifications, certificates, audit logs, chatbot FAQs
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  event_id uuid REFERENCES events(id) ON DELETE CASCADE,
  type varchar(40) NOT NULL,
  title varchar(180) NOT NULL,
  body text NOT NULL,
  related_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN (
    'JOIN_REQUEST',
    'PAYMENT',
    'SCORE',
    'CERTIFICATE',
    'ANNOUNCEMENT',
    'SYSTEM',
    'ROLE_PROMOTION',
    'VOLUNTEER_ASSIGNMENT'
  ));

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications (user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_event
  ON notifications (event_id, created_at DESC);

CREATE TABLE IF NOT EXISTS certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  verification_code varchar(64) NOT NULL,
  achievement_label varchar(50) NOT NULL DEFAULT 'Participation',
  issued_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE certificates ADD COLUMN IF NOT EXISTS id uuid;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS event_id uuid;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS team_id uuid;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS verification_code varchar(64);
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS achievement_label varchar(50);
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS issued_at timestamptz;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS created_at timestamptz;
-- Legacy non-participation labels are left untouched (this migration is
-- non-destructive). New writes are forced to Participation by the trigger.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM certificates WHERE achievement_label IS DISTINCT FROM 'Participation'
  ) THEN
    ALTER TABLE certificates DROP CONSTRAINT IF EXISTS certificates_label_check;
    ALTER TABLE certificates ADD CONSTRAINT certificates_label_check
      CHECK (achievement_label = 'Participation');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'certificates_team_event_fkey'
  ) THEN
    ALTER TABLE certificates ADD CONSTRAINT certificates_team_event_fkey
      FOREIGN KEY (team_id, event_id) REFERENCES teams (id, event_id) ON DELETE RESTRICT;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_certificates_verification_code
  ON certificates (verification_code);
CREATE UNIQUE INDEX IF NOT EXISTS uq_certificates_user_event
  ON certificates (user_id, event_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_admin_id uuid REFERENCES admins(id) ON DELETE SET NULL,
  action varchar(80) NOT NULL,
  target_team_id uuid REFERENCES teams(id) ON DELETE SET NULL,
  target_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  changes_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  actor_source varchar(20) NOT NULL DEFAULT 'UNKNOWN',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS actor_source varchar(20);
UPDATE audit_logs SET actor_source = 'UNKNOWN' WHERE actor_source IS NULL;
ALTER TABLE audit_logs ALTER COLUMN actor_source SET DEFAULT 'UNKNOWN';
ALTER TABLE audit_logs ALTER COLUMN actor_source SET NOT NULL;

-- A missing session actor is allowed only for explicitly unattributed rows;
-- application writes must set app.actor_admin_id / app.actor_user_id.
ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_one_actor_check;
ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_one_actor_check
  CHECK (
    (actor_user_id IS NULL) <> (actor_admin_id IS NULL)
    OR (actor_user_id IS NULL AND actor_admin_id IS NULL AND actor_source = 'UNKNOWN')
  );

CREATE INDEX IF NOT EXISTS idx_audit_logs_action_time
  ON audit_logs (action, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_team
  ON audit_logs (target_team_id, created_at DESC);

-- Audit identifiers are immutable historical values. Live FKs would either
-- null the actor/target on DELETE or block the DELETE outright, so remove them
-- and keep the recorded UUIDs intact.
ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_actor_user_id_fkey;
ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_actor_admin_id_fkey;
ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_target_team_id_fkey;
ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_target_user_id_fkey;

CREATE TABLE IF NOT EXISTS chatbot_faqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question varchar(255) NOT NULL,
  answer text NOT NULL,
  category varchar(50),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chatbot_faqs_active
  ON chatbot_faqs (is_active, category);

DROP TRIGGER IF EXISTS trg_chatbot_faqs_updated_at ON chatbot_faqs;
CREATE TRIGGER trg_chatbot_faqs_updated_at
BEFORE UPDATE ON chatbot_faqs
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

-- ---------------------------------------------------------------------------
-- Announcements: admin + volunteer authorship
-- ---------------------------------------------------------------------------

ALTER TABLE announcements ADD COLUMN IF NOT EXISTS author_user_id uuid;
ALTER TABLE announcements ADD COLUMN IF NOT EXISTS author_admin_id uuid;
ALTER TABLE announcements ADD COLUMN IF NOT EXISTS event_id uuid;
ALTER TABLE announcements ADD COLUMN IF NOT EXISTS audience varchar(20);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'announcements_author_user_id_fkey'
  ) THEN
    ALTER TABLE announcements ADD CONSTRAINT announcements_author_user_id_fkey
      FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'announcements_author_admin_id_fkey'
  ) THEN
    ALTER TABLE announcements ADD CONSTRAINT announcements_author_admin_id_fkey
      FOREIGN KEY (author_admin_id) REFERENCES admins(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'announcements_event_id_fkey'
  ) THEN
    ALTER TABLE announcements ADD CONSTRAINT announcements_event_id_fkey
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
  END IF;
END $$;

UPDATE announcements SET audience = 'ALL' WHERE audience IS NULL;
ALTER TABLE announcements ALTER COLUMN audience SET DEFAULT 'ALL';
ALTER TABLE announcements DROP CONSTRAINT IF EXISTS announcements_audience_check;
ALTER TABLE announcements ADD CONSTRAINT announcements_audience_check
  CHECK (audience IN ('ALL', 'EVENT'));

ALTER TABLE announcements DROP CONSTRAINT IF EXISTS announcements_author_check;
ALTER TABLE announcements ADD CONSTRAINT announcements_author_check
  CHECK (
    (author_user_id IS NOT NULL AND author_admin_id IS NULL)
    OR (author_user_id IS NULL AND author_admin_id IS NOT NULL)
  );

ALTER TABLE announcements DROP CONSTRAINT IF EXISTS announcements_published_at_check;
ALTER TABLE announcements ADD CONSTRAINT announcements_published_at_check
  CHECK (status <> 'PUBLISHED' OR published_at IS NOT NULL);
ALTER TABLE announcements DROP CONSTRAINT IF EXISTS announcements_event_audience_check;
ALTER TABLE announcements ADD CONSTRAINT announcements_event_audience_check
  CHECK (audience <> 'EVENT' OR event_id IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_announcements_event_status
  ON announcements (event_id, status, published_at DESC);

-- ---------------------------------------------------------------------------
-- Privacy-safe leaderboard views
-- ---------------------------------------------------------------------------

-- Drop first: leaderboard depends on leaderboard_public, and CREATE OR REPLACE
-- cannot change the column shape of an older incompatible view.
DROP VIEW IF EXISTS leaderboard;
DROP VIEW IF EXISTS leaderboard_public;
DROP VIEW IF EXISTS authorized_scores;

-- Same weighted/tie-break policy as schema/004 and the backend engine.
CREATE VIEW leaderboard_public AS
WITH published_rounds AS (
  SELECT r.id, r.event_id
  FROM rounds r
  WHERE r.status = 'PUBLISHED'
),
team_round AS (
  SELECT
    t.event_id,
    pr.id AS round_id,
    t.id AS team_id,
    t.name AS team_name,
    t.approval_status AS status
  FROM teams t
  JOIN published_rounds pr ON pr.event_id = t.event_id
),
criterion_scores AS (
  SELECT
    tr.team_id,
    tr.round_id,
    rc.id AS criterion_id,
    rc.weight,
    rc.sort_order,
    rc.criterion_key,
    coalesce(sum(s.points), 0) AS criterion_points
  FROM team_round tr
  JOIN round_criteria rc ON rc.round_id = tr.round_id AND rc.is_active
  LEFT JOIN scores s
    ON s.team_id = tr.team_id
   AND s.round_id = tr.round_id
   AND s.criterion_id = rc.id
  GROUP BY tr.team_id, tr.round_id, rc.id, rc.weight, rc.sort_order, rc.criterion_key
),
team_round_totals AS (
  SELECT
    tr.event_id,
    tr.round_id,
    tr.team_id,
    tr.team_name,
    tr.status,
    coalesce(sum(cs.criterion_points * cs.weight), 0) AS weighted_total,
    coalesce(
      array_agg(
        cs.criterion_points
        ORDER BY cs.weight DESC, cs.sort_order, lower(cs.criterion_key)
      ) FILTER (WHERE cs.criterion_id IS NOT NULL),
      '{}'::numeric[]
    ) AS tie_values
  FROM team_round tr
  LEFT JOIN criterion_scores cs
    ON cs.team_id = tr.team_id AND cs.round_id = tr.round_id
  GROUP BY tr.event_id, tr.round_id, tr.team_id, tr.team_name, tr.status
)
SELECT
  event_id,
  round_id,
  rank() OVER (
    PARTITION BY event_id, round_id
    ORDER BY weighted_total DESC, tie_values DESC
  ) AS rank_position,
  team_id,
  team_name,
  status
FROM team_round_totals
ORDER BY event_id, round_id, rank_position, lower(team_name);

CREATE OR REPLACE VIEW leaderboard AS
SELECT
  event_id,
  round_id,
  rank_position,
  team_id,
  team_name,
  status
FROM leaderboard_public;

-- Exact scores: security_barrier + actor filtering. With no session actor the
-- view returns zero rows, so an accidental public read cannot leak scores.
DROP VIEW IF EXISTS authorized_scores;
CREATE VIEW authorized_scores WITH (security_barrier = true) AS
SELECT
  e.id AS event_id,
  s.round_id,
  s.team_id,
  t.name AS team_name,
  s.criterion_id,
  rc.label AS criterion_label,
  s.points,
  s.feedback,
  s.updated_at,
  s.updated_by_user_id,
  s.updated_by_admin_id
FROM scores s
JOIN teams t ON t.id = s.team_id
JOIN events e ON e.id = t.event_id
LEFT JOIN round_criteria rc ON rc.id = s.criterion_id
WHERE invictoria_actor_is_admin()
   OR EXISTS (
     SELECT 1
     FROM teams vt
     WHERE vt.id = s.team_id
       AND (
         vt.leader_id = invictoria_actor_user_id()
         OR vt.member_2_id = invictoria_actor_user_id()
         OR vt.assigned_volunteer_id = invictoria_actor_user_id()
       )
   );

COMMENT ON VIEW authorized_scores IS
  'Exact scores. Requires app.actor_admin_id (admin) or app.actor_user_id '
  '(team leader, member 2, or assigned volunteer). No actor returns no rows.';

-- ===========================================================================
-- Enforcement layer
-- ===========================================================================
-- Every state-changing table writes an audit row. The actor comes from the
-- request-scoped GUCs; when the backend has not set one, the row is explicitly
-- marked UNKNOWN (the backend must stop doing that in its own fix). Secrets and
-- proof paths are never copied into changes_json.
CREATE OR REPLACE FUNCTION invictoria_audit_state_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_before jsonb := '{}'::jsonb;
  v_after jsonb := '{}'::jsonb;
  v_changed jsonb := '{}'::jsonb;
  v_key text;
  v_action varchar(80);
  v_actor_user uuid;
  v_actor_admin uuid;
  v_source varchar(20);
  v_target_team uuid;
  v_target_user uuid;
BEGIN
  IF invictoria_is_maintenance_write() THEN
    RETURN NULL;
  END IF;

  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    v_before := to_jsonb(OLD);
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    v_after := to_jsonb(NEW);
  END IF;

  FOR v_key IN
    SELECT jsonb_object_keys(CASE WHEN TG_OP = 'DELETE' THEN v_before ELSE v_after END)
  LOOP
    IF v_key NOT IN (
      'password_hash', 'proof_path', 'payment_reference',
      'created_at', 'updated_at'
    ) AND v_before -> v_key IS DISTINCT FROM v_after -> v_key THEN
      v_changed := v_changed || jsonb_build_object(
        v_key, jsonb_build_object('from', v_before -> v_key, 'to', v_after -> v_key)
      );
    END IF;
  END LOOP;

  v_action := left(upper(TG_TABLE_NAME) || '_' || upper(TG_OP), 80);
  v_actor_user := invictoria_actor_user_id();
  v_actor_admin := invictoria_actor_admin_id();
  v_source := CASE
    WHEN v_actor_user IS NOT NULL OR v_actor_admin IS NOT NULL THEN 'SESSION'
    ELSE 'UNKNOWN'
  END;

  IF TG_TABLE_NAME = 'teams' THEN
    v_target_team := coalesce(v_after ->> 'id', v_before ->> 'id')::uuid;
  ELSIF TG_TABLE_NAME IN ('team_join_requests', 'member_payments', 'scores', 'certificates') THEN
    v_target_team := coalesce(v_after ->> 'team_id', v_before ->> 'team_id')::uuid;
  END IF;

  IF TG_TABLE_NAME = 'users' THEN
    v_target_user := coalesce(v_after ->> 'id', v_before ->> 'id')::uuid;
  ELSIF TG_TABLE_NAME IN ('team_join_requests', 'member_payments', 'certificates') THEN
    v_target_user := coalesce(
      v_after ->> 'requester_id', v_after ->> 'user_id',
      v_before ->> 'requester_id', v_before ->> 'user_id'
    )::uuid;
  END IF;

  INSERT INTO audit_logs (
    actor_user_id, actor_admin_id, action, target_team_id, target_user_id,
    changes_json, actor_source
  ) VALUES (
    v_actor_user, v_actor_admin, v_action, v_target_team, v_target_user,
    jsonb_build_object('changes', v_changed, 'db_role', session_user), v_source
  );

  RETURN NULL;
END;
$$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users', 'admins', 'teams', 'team_join_requests', 'payment_config',
    'member_payments', 'rounds', 'round_criteria', 'matches', 'scores',
    'announcements', 'certificates'
  ] LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS trg_audit_%1$I ON %1$I', t
    );
    EXECUTE format(
      'CREATE TRIGGER trg_audit_%1$I AFTER INSERT OR UPDATE OR DELETE ON %1$I '
      'FOR EACH ROW EXECUTE FUNCTION invictoria_audit_state_change()', t
    );
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION invictoria_protect_audit_logs()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF invictoria_is_maintenance_write() THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;
  RAISE EXCEPTION 'audit_logs are append-only';
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION invictoria_protect_audit_logs();

-- Participant <-> volunteer is a prohibited conflict-of-interest transition,
-- and a volunteer cannot hold team membership while holding official access.
CREATE OR REPLACE FUNCTION invictoria_enforce_role_conflicts()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF invictoria_is_maintenance_write()
     OR NEW.role IS NOT DISTINCT FROM OLD.role THEN
    RETURN NEW;
  END IF;

  IF (OLD.role = 'VOLUNTEER' AND NEW.role = 'PARTICIPANT')
     OR (OLD.role = 'PARTICIPANT' AND NEW.role = 'VOLUNTEER') THEN
    RAISE EXCEPTION 'Illegal participant/volunteer role transition';
  END IF;

  IF NEW.role = 'VOLUNTEER' AND (
    EXISTS (SELECT 1 FROM teams t WHERE t.leader_id = NEW.id OR t.member_2_id = NEW.id)
    OR EXISTS (
      SELECT 1 FROM team_join_requests jr
      WHERE jr.requester_id = NEW.id AND jr.status IN ('PENDING', 'ACCEPTED')
    )
  ) THEN
    RAISE EXCEPTION 'A team member or join requester cannot become a volunteer';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_role_conflicts ON users;
CREATE TRIGGER trg_users_role_conflicts
BEFORE UPDATE OF role ON users
FOR EACH ROW EXECUTE FUNCTION invictoria_enforce_role_conflicts();

-- One normalized email cannot exist in both identity tables.
CREATE OR REPLACE FUNCTION invictoria_enforce_email_separation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF invictoria_is_maintenance_write() THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'users' THEN
    IF EXISTS (
      SELECT 1 FROM admins a
      WHERE lower(btrim(a.email)) = lower(btrim(NEW.email))
    ) THEN
      RAISE EXCEPTION 'Email already registered as an admin';
    END IF;
  ELSIF EXISTS (
    SELECT 1 FROM users u
    WHERE lower(btrim(u.email)) = lower(btrim(NEW.email))
  ) THEN
    RAISE EXCEPTION 'Email already registered as a user';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_email_separation ON users;
CREATE TRIGGER trg_users_email_separation
BEFORE INSERT OR UPDATE OF email ON users
FOR EACH ROW EXECUTE FUNCTION invictoria_enforce_email_separation();
DROP TRIGGER IF EXISTS trg_admins_email_separation ON admins;
CREATE TRIGGER trg_admins_email_separation
BEFORE INSERT OR UPDATE OF email ON admins
FOR EACH ROW EXECUTE FUNCTION invictoria_enforce_email_separation();

-- Matches cannot span events and their winner must be a participant.
CREATE OR REPLACE FUNCTION invictoria_enforce_match_invariants()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_event uuid;
  v_team_event uuid;
  v_team uuid;
BEGIN
  IF invictoria_is_maintenance_write() THEN
    RETURN NEW;
  END IF;

  SELECT event_id INTO v_event FROM rounds WHERE id = NEW.round_id;
  IF v_event IS NULL THEN
    RAISE EXCEPTION 'Unknown round for match';
  END IF;

  FOREACH v_team IN ARRAY ARRAY[NEW.team_a_id, NEW.team_b_id] LOOP
    IF v_team IS NOT NULL THEN
      SELECT event_id INTO v_team_event FROM teams WHERE id = v_team;
      IF v_team_event IS DISTINCT FROM v_event THEN
        RAISE EXCEPTION 'Match teams must belong to the round event';
      END IF;
    END IF;
  END LOOP;

  IF NEW.winner_team_id IS NOT NULL
     AND NEW.winner_team_id <> NEW.team_a_id
     AND NEW.winner_team_id <> NEW.team_b_id THEN
    RAISE EXCEPTION 'Match winner must be one of the two teams';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_matches_invariants ON matches;
CREATE TRIGGER trg_matches_invariants
BEFORE INSERT OR UPDATE ON matches
FOR EACH ROW EXECUTE FUNCTION invictoria_enforce_match_invariants();

-- Rounds may only use a topic from the same event; publication is server-time.
CREATE OR REPLACE FUNCTION invictoria_enforce_round_invariants()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_topic_event uuid;
BEGIN
  IF invictoria_is_maintenance_write() THEN
    RETURN NEW;
  END IF;

  IF NEW.topic_id IS NOT NULL THEN
    SELECT event_id INTO v_topic_event FROM topics WHERE id = NEW.topic_id;
    IF v_topic_event IS NOT NULL AND v_topic_event <> NEW.event_id THEN
      RAISE EXCEPTION 'Round topic belongs to a different event';
    END IF;
  END IF;

  IF NEW.status = 'PUBLISHED' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.published_at := coalesce(NEW.published_at, now());
    ELSIF OLD.status IS DISTINCT FROM 'PUBLISHED' THEN
      NEW.published_at := coalesce(NEW.published_at, now());
    ELSIF NEW.published_at IS NULL THEN
      NEW.published_at := OLD.published_at;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_rounds_invariants ON rounds;
CREATE TRIGGER trg_rounds_invariants
BEFORE INSERT OR UPDATE ON rounds
FOR EACH ROW EXECUTE FUNCTION invictoria_enforce_round_invariants();

-- Certificates are participation-only and only after event completion.
CREATE OR REPLACE FUNCTION invictoria_enforce_certificate_invariants()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_completed boolean;
  v_team_event uuid;
  v_leader uuid;
  v_member uuid;
BEGIN
  IF invictoria_is_maintenance_write() THEN
    RETURN NEW;
  END IF;

  NEW.achievement_label := 'Participation';

  SELECT is_completed INTO v_completed FROM events WHERE id = NEW.event_id;
  IF v_completed IS NOT true THEN
    RAISE EXCEPTION 'Certificates can only be issued after event completion';
  END IF;

  SELECT event_id, leader_id, member_2_id
  INTO v_team_event, v_leader, v_member
  FROM teams WHERE id = NEW.team_id;
  IF v_team_event IS DISTINCT FROM NEW.event_id THEN
    RAISE EXCEPTION 'Certificate team and event do not match';
  END IF;
  IF NEW.user_id IS DISTINCT FROM v_leader AND NEW.user_id IS DISTINCT FROM v_member THEN
    RAISE EXCEPTION 'Certificate recipient is not a member of the team';
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.issued_at := coalesce(NEW.issued_at, now());
  ELSE
    NEW.issued_at := OLD.issued_at;
    NEW.user_id := OLD.user_id;
    NEW.event_id := OLD.event_id;
    NEW.team_id := OLD.team_id;
    NEW.verification_code := OLD.verification_code;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_certificates_invariants ON certificates;
CREATE TRIGGER trg_certificates_invariants
BEFORE INSERT OR UPDATE ON certificates
FOR EACH ROW EXECUTE FUNCTION invictoria_enforce_certificate_invariants();

-- Announcements: canonical author role and server-owned publication time.
CREATE OR REPLACE FUNCTION invictoria_enforce_announcement_invariants()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_role varchar(20);
  v_admin_active boolean;
BEGIN
  IF invictoria_is_maintenance_write() THEN
    RETURN NEW;
  END IF;

  IF NEW.author_user_id IS NOT NULL THEN
    SELECT role INTO v_role FROM users WHERE id = NEW.author_user_id;
    IF v_role IS DISTINCT FROM 'VOLUNTEER' THEN
      RAISE EXCEPTION 'User-authored announcements require a volunteer author';
    END IF;
  END IF;

  IF NEW.author_admin_id IS NOT NULL THEN
    SELECT is_active INTO v_admin_active FROM admins WHERE id = NEW.author_admin_id;
    IF v_admin_active IS NOT true THEN
      RAISE EXCEPTION 'Admin author must be active';
    END IF;
  END IF;

  IF NEW.status = 'PUBLISHED' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.published_at := coalesce(NEW.published_at, now());
    ELSIF OLD.status IS DISTINCT FROM 'PUBLISHED' THEN
      NEW.published_at := coalesce(NEW.published_at, now());
    ELSIF NEW.published_at IS NULL THEN
      NEW.published_at := OLD.published_at;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_announcements_invariants ON announcements;
CREATE TRIGGER trg_announcements_invariants
BEFORE INSERT OR UPDATE ON announcements
FOR EACH ROW EXECUTE FUNCTION invictoria_enforce_announcement_invariants();

-- Explicit privilege boundary: the public reader role gets rank-only rows and
-- never the exact-score or payment-proof tables.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'invictoria_public_reader') THEN
    CREATE ROLE invictoria_public_reader NOLOGIN;
  END IF;
EXCEPTION WHEN insufficient_privilege THEN
  NULL;
END
$$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'invictoria_public_reader') THEN
    GRANT SELECT ON leaderboard_public, leaderboard TO invictoria_public_reader;
  END IF;
END $$;
REVOKE SELECT ON scores, authorized_scores, member_payments FROM PUBLIC;

-- Restore normal session state: application writes are now fully enforced.
RESET app.invictoria_system_write;

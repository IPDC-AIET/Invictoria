-- Canonical platform migration — project-owner-approved via CR-002/003/004.
-- PostgreSQL 15+. Apply after the owner schema files and before 007-indexes.sql.
-- Non-destructive: no DROP TABLE/DELETE. Legacy files are documented, not applied.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION invictoria_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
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

ALTER TABLE users ALTER COLUMN role SET DEFAULT 'USER';
ALTER TABLE users ALTER COLUMN is_active SET DEFAULT true;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('USER', 'PARTICIPANT', 'VOLUNTEER'));

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email ON users (lower(btrim(email)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_usn ON users (upper(btrim(usn)));
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

ALTER TABLE admins ADD COLUMN IF NOT EXISTS role varchar(20);
UPDATE admins SET role = 'ADMIN' WHERE role IS NULL;
ALTER TABLE admins ALTER COLUMN role SET DEFAULT 'ADMIN';
ALTER TABLE admins DROP CONSTRAINT IF EXISTS admins_role_check;
ALTER TABLE admins ADD CONSTRAINT admins_role_check
  CHECK (role IN ('ADMIN', 'SUPER_ADMIN'));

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

CREATE INDEX IF NOT EXISTS idx_events_timing ON events (starts_at, ends_at, is_completed);

DROP TRIGGER IF EXISTS trg_events_updated_at ON events;
CREATE TRIGGER trg_events_updated_at
BEFORE UPDATE ON events
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

-- ---------------------------------------------------------------------------
-- Teams: strict 2-member model
-- ---------------------------------------------------------------------------

ALTER TABLE teams ADD COLUMN IF NOT EXISTS event_id uuid;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS leader_id uuid;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS member_2_id uuid;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS assigned_volunteer_id uuid;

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

CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_event_name
  ON teams (event_id, lower(btrim(name)));
CREATE INDEX IF NOT EXISTS idx_teams_event_approval
  ON teams (event_id, approval_status);
CREATE INDEX IF NOT EXISTS idx_teams_volunteer
  ON teams (assigned_volunteer_id);

ALTER TABLE teams DROP CONSTRAINT IF EXISTS teams_strict_two_check;
ALTER TABLE teams ADD CONSTRAINT teams_strict_two_check
  CHECK (team_size BETWEEN 1 AND 2);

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

CREATE OR REPLACE FUNCTION invictoria_enforce_one_team_membership()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.member_2_id IS NOT NULL AND NEW.member_2_id = NEW.leader_id THEN
    RAISE EXCEPTION 'Leader and member 2 must be different users';
  END IF;

  IF NEW.leader_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM teams t
    WHERE t.id <> NEW.id
      AND t.event_id = NEW.event_id
      AND (t.leader_id = NEW.leader_id OR t.member_2_id = NEW.leader_id)
  ) THEN
    RAISE EXCEPTION 'User is already a member of another team for this event';
  END IF;

  IF NEW.member_2_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM teams t
    WHERE t.id <> NEW.id
      AND t.event_id = NEW.event_id
      AND (t.leader_id = NEW.member_2_id OR t.member_2_id = NEW.member_2_id)
  ) THEN
    RAISE EXCEPTION 'User is already a member of another team for this event';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_teams_one_membership ON teams;
CREATE TRIGGER trg_teams_one_membership
BEFORE INSERT OR UPDATE OF leader_id, member_2_id ON teams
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

ALTER TABLE team_join_requests DROP CONSTRAINT IF EXISTS team_join_requests_status_check;
ALTER TABLE team_join_requests ADD CONSTRAINT team_join_requests_status_check
  CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED'));

CREATE UNIQUE INDEX IF NOT EXISTS uq_one_pending_request_per_user_team
  ON team_join_requests (team_id, requester_id)
  WHERE status = 'PENDING';
CREATE INDEX IF NOT EXISTS idx_join_requests_team_status
  ON team_join_requests (team_id, status);

DROP TRIGGER IF EXISTS trg_join_requests_updated_at ON team_join_requests;
CREATE TRIGGER trg_join_requests_updated_at
BEFORE UPDATE ON team_join_requests
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

CREATE OR REPLACE FUNCTION invictoria_prevent_join_full_team()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE v_member_2 uuid;
BEGIN
  SELECT member_2_id INTO v_member_2 FROM teams WHERE id = NEW.team_id FOR UPDATE;

  IF v_member_2 IS NOT NULL THEN
    RAISE EXCEPTION 'Team already has 2 members';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_join_requests_not_full ON team_join_requests;
CREATE TRIGGER trg_join_requests_not_full
BEFORE INSERT ON team_join_requests
FOR EACH ROW EXECUTE FUNCTION invictoria_prevent_join_full_team();

CREATE OR REPLACE FUNCTION invictoria_accept_join_request()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_member_2 uuid;
  v_event_id uuid;
BEGIN
  IF NEW.status <> 'ACCEPTED' OR OLD.status = 'ACCEPTED' THEN
    RETURN NEW;
  END IF;

  SELECT member_2_id, event_id
  INTO v_member_2, v_event_id
  FROM teams
  WHERE id = NEW.team_id
  FOR UPDATE;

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
      rejection_reason = 'Another request was accepted',
      updated_at = now()
  WHERE team_id = NEW.team_id
    AND id <> NEW.id
    AND status = 'PENDING';

  -- AFTER triggers cannot persist changes made to NEW, so write the timestamps
  -- explicitly. Status is unchanged here, so this does not recurse.
  UPDATE team_join_requests
  SET reviewed_at = coalesce(reviewed_at, now()),
      accepted_at = coalesce(accepted_at, now()),
      updated_at = now()
  WHERE id = NEW.id;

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
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS payment_type varchar(20);
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS proof_amount_paise integer;
ALTER TABLE member_payments ADD COLUMN IF NOT EXISTS proof_owner_user_id uuid;

UPDATE member_payments SET payment_type = 'SOLO' WHERE payment_type IS NULL;
UPDATE member_payments SET proof_amount_paise = amount_paise
  WHERE proof_amount_paise IS NULL;
UPDATE member_payments SET proof_owner_user_id = user_id
  WHERE proof_owner_user_id IS NULL;

ALTER TABLE member_payments ALTER COLUMN payment_type SET DEFAULT 'SOLO';
ALTER TABLE member_payments ALTER COLUMN payment_type SET NOT NULL;
ALTER TABLE member_payments ALTER COLUMN proof_amount_paise SET NOT NULL;
ALTER TABLE member_payments ALTER COLUMN proof_owner_user_id SET NOT NULL;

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

CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_member_payment
  ON member_payments (event_id, user_id)
  WHERE status <> 'REJECTED';
CREATE INDEX IF NOT EXISTS idx_member_payments_team_status
  ON member_payments (team_id, status);
CREATE INDEX IF NOT EXISTS idx_member_payments_review
  ON member_payments (status, submitted_at);

DROP TRIGGER IF EXISTS trg_member_payments_updated_at ON member_payments;
CREATE TRIGGER trg_member_payments_updated_at
BEFORE UPDATE ON member_payments
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

-- ---------------------------------------------------------------------------
-- Rounds, criteria, and scores
-- ---------------------------------------------------------------------------

ALTER TABLE rounds ADD COLUMN IF NOT EXISTS event_id uuid;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS is_scoring_open boolean;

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

CREATE UNIQUE INDEX IF NOT EXISTS uq_round_criteria_key
  ON round_criteria (round_id, lower(btrim(criterion_key)));
CREATE INDEX IF NOT EXISTS idx_round_criteria_round
  ON round_criteria (round_id, sort_order);

DROP TRIGGER IF EXISTS trg_round_criteria_updated_at ON round_criteria;
CREATE TRIGGER trg_round_criteria_updated_at
BEFORE UPDATE ON round_criteria
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

ALTER TABLE scores ADD COLUMN IF NOT EXISTS criterion_id uuid;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS points numeric(10,2);
ALTER TABLE scores ADD COLUMN IF NOT EXISTS feedback text;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS updated_by_user_id uuid;
ALTER TABLE scores ADD COLUMN IF NOT EXISTS updated_by_admin_id uuid;

DO $$
BEGIN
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

CREATE UNIQUE INDEX IF NOT EXISTS uq_scores_canonical
  ON scores (
    team_id,
    round_id,
    coalesce(match_id, '00000000-0000-0000-0000-000000000000'::uuid),
    criterion_id
  )
  WHERE criterion_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_scores_points_round_team
  ON scores (round_id, team_id);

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
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_one_actor_check;
ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_one_actor_check
  CHECK ((actor_user_id IS NULL) <> (actor_admin_id IS NULL));

CREATE INDEX IF NOT EXISTS idx_audit_logs_action_time
  ON audit_logs (action, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_team
  ON audit_logs (target_team_id, created_at DESC);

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
    OR (author_user_id IS NULL AND author_admin_id IS NULL AND created_by IS NOT NULL)
  );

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

CREATE OR REPLACE VIEW leaderboard_public AS
WITH published_rounds AS (
  SELECT r.id, r.event_id
  FROM rounds r
  WHERE r.status = 'PUBLISHED'
),
team_round_totals AS (
  SELECT
    t.event_id,
    pr.id AS round_id,
    t.id AS team_id,
    t.name AS team_name,
    t.approval_status AS status,
    coalesce(sum(s.points), 0) AS total_points
  FROM teams t
  JOIN published_rounds pr ON pr.event_id = t.event_id
  LEFT JOIN scores s ON s.team_id = t.id AND s.round_id = pr.id
  GROUP BY t.event_id, pr.id, t.id, t.name, t.approval_status
)
SELECT
  event_id,
  round_id,
  rank() OVER (
    PARTITION BY event_id, round_id
    ORDER BY total_points DESC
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

CREATE OR REPLACE VIEW authorized_scores AS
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
LEFT JOIN round_criteria rc ON rc.id = s.criterion_id;

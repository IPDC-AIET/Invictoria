-- Canonical core schema — project-owner-approved via CR-002.
-- PostgreSQL 15+. Apply before 001-topics-admin.sql.
-- UUID everywhere. No payment-gateway tables or webhook idempotency.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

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

-- Maintenance/maintainer-only escape hatch for migrations and the demo seed.
-- A session must be a member of invictoria_maintainer AND explicitly set the
-- GUC; the application role never is, so application writes cannot bypass the
-- enforcement triggers added in migrations/006-canonical-platform.sql.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'invictoria_maintainer') THEN
    CREATE ROLE invictoria_maintainer NOLOGIN;
  END IF;
EXCEPTION WHEN insufficient_privilege THEN
  NULL; -- Managed databases may forbid role creation; enforcement stays active.
END
$$;

CREATE OR REPLACE FUNCTION invictoria_is_maintenance_write()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = pg_catalog, public
AS $$
  SELECT current_setting('app.invictoria_system_write', true) = 'on'
     AND to_regrole('invictoria_maintainer') IS NOT NULL
     AND pg_has_role(session_user, to_regrole('invictoria_maintainer'), 'MEMBER');
$$;

-- Request-scoped actor identity. The backend must set exactly one of these
-- GUCs from the verified JWT before writing; otherwise exact-score views fail
-- closed and audit rows are recorded as unattributed UNKNOWN writes.
CREATE OR REPLACE FUNCTION invictoria_actor_admin_id()
RETURNS uuid
LANGUAGE sql
STABLE
SET search_path = pg_catalog, public
AS $$
  SELECT nullif(current_setting('app.actor_admin_id', true), '')::uuid;
$$;

CREATE OR REPLACE FUNCTION invictoria_actor_user_id()
RETURNS uuid
LANGUAGE sql
STABLE
SET search_path = pg_catalog, public
AS $$
  SELECT nullif(current_setting('app.actor_user_id', true), '')::uuid;
$$;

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
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_role_check CHECK (role IN ('USER', 'PARTICIPANT', 'VOLUNTEER')),
  CONSTRAINT users_password_hash_not_blank CHECK (btrim(password_hash) <> '')
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email ON users (lower(btrim(email)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_usn ON users (upper(btrim(usn)));
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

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
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT events_date_order_check
    CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at),
  CONSTRAINT events_registration_deadline_check
    CHECK (
      registration_closes_at IS NULL OR starts_at IS NULL
      OR registration_closes_at <= starts_at
    )
);

CREATE INDEX IF NOT EXISTS idx_events_timing
  ON events (starts_at, ends_at, is_completed);

DROP TRIGGER IF EXISTS trg_events_updated_at ON events;
CREATE TRIGGER trg_events_updated_at
BEFORE UPDATE ON events
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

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
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payment_config_type_check
    CHECK (payment_type IN ('SOLO', 'PAIR_TOTAL', 'JOINER'))
);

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

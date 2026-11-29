-- Canonical core schema — project-owner-approved via CR-002.
-- PostgreSQL 15+. Apply before 001-topics-admin.sql.
-- UUID everywhere. No payment-gateway tables or webhook idempotency.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION invictoria_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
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
  CONSTRAINT users_role_check CHECK (role IN ('USER', 'PARTICIPANT', 'VOLUNTEER'))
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
  updated_at timestamptz NOT NULL DEFAULT now()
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

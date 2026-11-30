-- LEGACY / RETIRED — DO NOT APPLY. Superseded by schema/000-core.sql.
--
-- This file previously created a gateway-oriented users/teams schema with
-- `user_role` enum values ('ADMIN', 'TEAM_USER'), team sizes up to 4,
-- `payment_orders`, `payments` and `webhook_events`. Applying it alongside the
-- canonical schema pre-created incompatible tables via CREATE TABLE IF NOT
-- EXISTS, silently skipping canonical columns and reintroducing gateway
-- tables. It is therefore kept as documentation only: every statement below
-- is inside a block comment and cannot be executed by psql.
--
-- Use instead, in order:
--   schema/000-core.sql
--   schema/001-topics-admin.sql
--   schema/002-announcements.sql
--   schema/002-teams.sql
--   schema/003-rounds-matches.sql
--   schema/004-scores-leaderboard.sql
--   migrations/006-canonical-platform.sql
--   schema/007-indexes.sql
--
-- Legacy reference (inert):
/*
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('ADMIN', 'TEAM_USER');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'approval_status') THEN
    CREATE TYPE approval_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
    CREATE TYPE payment_status AS ENUM ('PENDING', 'SUCCESS', 'FAILED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
    CREATE TYPE order_status AS ENUM ('CREATED', 'PAID', 'FAILED');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL UNIQUE,
  password_hash varchar(255) NOT NULL,
  last_login timestamptz,
  role user_role NOT NULL DEFAULT 'TEAM_USER',
  is_active boolean NOT NULL DEFAULT true,
  is_staff boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(150) NOT NULL UNIQUE,
  institution varchar(200) NOT NULL,
  team_size smallint NOT NULL CHECK (team_size BETWEEN 1 AND 4),
  created_by uuid NOT NULL REFERENCES users(id),
  approval_status approval_status NOT NULL DEFAULT 'PENDING',
  reviewed_by uuid REFERENCES users(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  name varchar(120) NOT NULL,
  email varchar(255) NOT NULL,
  phone varchar(20),
  is_leader boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, email)
);

CREATE TABLE IF NOT EXISTS payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  amount_paise integer NOT NULL CHECK (amount_paise > 0),
  currency varchar(3) NOT NULL DEFAULT 'INR',
  status order_status NOT NULL DEFAULT 'CREATED',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES payment_orders(id) ON DELETE CASCADE,
  status payment_status NOT NULL DEFAULT 'PENDING',
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_successful_payment_per_order
  ON payments (order_id) WHERE status = 'SUCCESS';

CREATE TABLE IF NOT EXISTS webhook_events (
  event_id varchar(120) PRIMARY KEY,
  event_type varchar(80) NOT NULL,
  payload jsonb NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);
*/

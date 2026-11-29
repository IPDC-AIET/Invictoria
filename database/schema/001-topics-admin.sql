-- DB1 · akash — admins + topics. Apply after 000-core.sql.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'topic_status') THEN
    CREATE TYPE topic_status AS ENUM ('DRAFT', 'PUBLISHED');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL,
  password_hash varchar(255) NOT NULL,
  full_name varchar(120),
  role varchar(20) NOT NULL DEFAULT 'ADMIN',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT admins_role_check CHECK (role IN ('ADMIN', 'SUPER_ADMIN'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_admins_email ON admins (lower(btrim(email)));

CREATE TABLE IF NOT EXISTS topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(180) NOT NULL,
  description text,
  status topic_status NOT NULL DEFAULT 'DRAFT',
  created_by uuid REFERENCES admins(id),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT topics_title_unique UNIQUE (title)
);

CREATE INDEX IF NOT EXISTS idx_topics_status_published
  ON topics (status, published_at DESC);

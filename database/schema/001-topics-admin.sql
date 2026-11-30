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
  CONSTRAINT admins_role_check CHECK (role IN ('ADMIN', 'SUPER_ADMIN')),
  CONSTRAINT admins_password_hash_not_blank CHECK (btrim(password_hash) <> '')
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_admins_email ON admins (lower(btrim(email)));

-- True only for an active canonical admin identified by the request-scoped GUC.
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

CREATE TABLE IF NOT EXISTS topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES events(id) ON DELETE CASCADE,
  title varchar(180) NOT NULL,
  description text,
  status topic_status NOT NULL DEFAULT 'DRAFT',
  created_by uuid REFERENCES admins(id),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT topics_title_unique UNIQUE (title),
  -- A published topic must carry a server-side publication timestamp.
  CONSTRAINT topics_published_at_check
    CHECK (status <> 'PUBLISHED' OR published_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_topics_status_published
  ON topics (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_topics_event
  ON topics (event_id, status);

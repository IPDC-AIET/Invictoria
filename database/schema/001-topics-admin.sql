-- DB1 · akash -- admins + topics. Apply after 000-core.sql.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'topic_status') THEN
    CREATE TYPE topic_status AS ENUM ('DRAFT', 'PUBLISHED');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL,
  -- password_hash uses text (unlimited) to match migration 006-canonical-platform.sql.
  -- The schema previously declared varchar(255); 006 upgrades to text. (audit 9.2)
  password_hash text NOT NULL,
  -- full_name is nullable in SQL. Django inserts '' not NULL; display logic must
  -- coalesce(nullif(full_name,''), email). (audit 4.7)
  full_name varchar(120),
  role varchar(20) NOT NULL DEFAULT 'ADMIN',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT admins_role_check CHECK (role IN ('ADMIN', 'SUPER_ADMIN')),
  CONSTRAINT admins_password_hash_not_blank CHECK (btrim(password_hash) <> '')
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_admins_email ON admins (lower(btrim(email)));

DROP TRIGGER IF EXISTS trg_admins_updated_at ON admins;
CREATE TRIGGER trg_admins_updated_at
BEFORE UPDATE ON admins
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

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
  -- ON DELETE SET NULL: deleting an admin who authored topics nullifies created_by
  -- instead of blocking the deletion. Aligns with Django on_delete=SET_NULL (audit 2.2 / 1.6).
  created_by uuid REFERENCES admins(id) ON DELETE SET NULL,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Uniqueness is scoped to (event_id, title) so two events can share a topic name.
  -- Global topics (event_id IS NULL) are unique by title among other global topics. (audit 3.1)
  CONSTRAINT topics_event_title_unique UNIQUE (event_id, title),
  -- A published topic must carry a server-side publication timestamp.
  CONSTRAINT topics_published_at_check
    CHECK (status <> 'PUBLISHED' OR published_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_topics_status_published
  ON topics (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_topics_event
  ON topics (event_id, status);

-- updated_at trigger was missing from this file (audit 11.3 / 14.2).
DROP TRIGGER IF EXISTS trg_topics_updated_at ON topics;
CREATE TRIGGER trg_topics_updated_at
BEFORE UPDATE ON topics
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

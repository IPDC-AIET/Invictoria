-- Announcements — database team (project-owner assigned). Apply after 000-core.sql and 001-topics-admin.sql.
-- Authors can be volunteers (users) or admins/super admins (admins).
CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(180) NOT NULL,
  body text NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PUBLISHED')),
  published_at timestamptz,
  author_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  author_admin_id uuid REFERENCES admins(id) ON DELETE SET NULL,
  created_by uuid REFERENCES admins(id) ON DELETE SET NULL,
  event_id uuid REFERENCES events(id) ON DELETE CASCADE,
  audience varchar(20) NOT NULL DEFAULT 'ALL'
    CHECK (audience IN ('ALL', 'EVENT')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Exactly one canonical author. Legacy created_by is metadata only and can
  -- never satisfy the author rule.
  CONSTRAINT announcements_author_check CHECK (
    (author_user_id IS NOT NULL AND author_admin_id IS NULL)
    OR (author_user_id IS NULL AND author_admin_id IS NOT NULL)
  ),
  CONSTRAINT announcements_published_at_check
    CHECK (status <> 'PUBLISHED' OR published_at IS NOT NULL),
  CONSTRAINT announcements_event_audience_check
    CHECK (audience <> 'EVENT' OR event_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_announcements_status_published
  ON announcements (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_event_status
  ON announcements (event_id, status, published_at DESC);

DROP TRIGGER IF EXISTS trg_announcements_updated_at ON announcements;
CREATE TRIGGER trg_announcements_updated_at
BEFORE UPDATE ON announcements
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

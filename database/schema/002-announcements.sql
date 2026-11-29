-- Announcements schema — owner D6. Apply after 001-topics-admin.sql.
-- Required by the Invictoria announcements feature (GET /api/v1/announcements,
-- POST /api/v1/admin/announcements). Non-destructive: uses IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(180) NOT NULL,
  body text NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PUBLISHED')),
  published_at timestamptz,
  created_by uuid REFERENCES admins(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Index for listing published announcements is created in 003-indexes.sql.
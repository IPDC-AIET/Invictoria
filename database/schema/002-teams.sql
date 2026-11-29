-- DB2 · avin — teams + team_members. Apply after 001-topics-admin.sql.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'approval_status') THEN
    CREATE TYPE approval_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(150) NOT NULL UNIQUE,
  institution varchar(200) NOT NULL,
  team_size smallint NOT NULL CHECK (team_size BETWEEN 1 AND 4),
  approval_status approval_status NOT NULL DEFAULT 'PENDING',
  reviewed_by uuid REFERENCES admins(id),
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

CREATE INDEX IF NOT EXISTS idx_teams_approval_status ON teams (approval_status);
CREATE INDEX IF NOT EXISTS idx_team_members_team ON team_members (team_id);

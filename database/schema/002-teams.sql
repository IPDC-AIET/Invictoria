-- DB2 · avin -- strict 2-member teams + join requests. Apply after 001-topics-admin.sql.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'approval_status') THEN
    CREATE TYPE approval_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name varchar(150) NOT NULL,
  institution varchar(200) NOT NULL,
  team_size smallint NOT NULL DEFAULT 1 CHECK (team_size BETWEEN 1 AND 2),
  leader_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  member_2_id uuid REFERENCES users(id) ON DELETE SET NULL,
  assigned_volunteer_id uuid REFERENCES users(id) ON DELETE SET NULL,
  approval_status approval_status NOT NULL DEFAULT 'PENDING',
  -- ON DELETE SET NULL: deleting the reviewing admin nullifies reviewed_by instead of
  -- blocking the deletion. Aligns with Django on_delete=SET_NULL (audit 2.3).
  reviewed_by uuid REFERENCES admins(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT teams_strict_two_check
    CHECK (
      team_size BETWEEN 1 AND 2
      AND team_size = CASE WHEN member_2_id IS NULL THEN 1 ELSE 2 END
    ),
  CONSTRAINT teams_members_distinct_check
    CHECK (member_2_id IS NULL OR member_2_id <> leader_id)
);

-- Composite keys let join requests and payments prove they belong to the
-- same event as the team they reference (no cross-event references).
CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_id_event ON teams (id, event_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_event_leader
  ON teams (event_id, leader_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_event_member_2
  ON teams (event_id, member_2_id) WHERE member_2_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_event_name
  ON teams (event_id, lower(btrim(name)));
CREATE INDEX IF NOT EXISTS idx_teams_event_approval
  ON teams (event_id, approval_status);
CREATE INDEX IF NOT EXISTS idx_teams_volunteer
  ON teams (assigned_volunteer_id);

DROP TRIGGER IF EXISTS trg_teams_updated_at ON teams;
CREATE TRIGGER trg_teams_updated_at
BEFORE UPDATE ON teams
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

CREATE TABLE IF NOT EXISTS team_join_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  requester_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT team_join_requests_team_event_fkey
    FOREIGN KEY (team_id, event_id) REFERENCES teams (id, event_id) ON DELETE CASCADE,
  status varchar(20) NOT NULL DEFAULT 'PENDING',
  reviewed_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  accepted_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT team_join_requests_status_check
    CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_one_pending_request_per_user_team
  ON team_join_requests (team_id, requester_id)
  WHERE status = 'PENDING';
CREATE INDEX IF NOT EXISTS idx_join_requests_team_status
  ON team_join_requests (team_id, status);
CREATE INDEX IF NOT EXISTS idx_join_requests_event_status
  ON team_join_requests (event_id, status);
CREATE INDEX IF NOT EXISTS idx_join_requests_requester
  ON team_join_requests (requester_id, status);

DROP TRIGGER IF EXISTS trg_join_requests_updated_at ON team_join_requests;
CREATE TRIGGER trg_join_requests_updated_at
BEFORE UPDATE ON team_join_requests
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

-- LEGACY / RETIRED — DO NOT APPLY. Superseded by schema/002-teams.sql and
-- migrations/006-canonical-platform.sql.
--
-- This file previously created a flexible `teams` table with `team_name`,
-- `stripe_session_id` and a `team_members` child table. When applied before the
-- canonical files, CREATE TABLE IF NOT EXISTS skipped the canonical `teams`
-- definition and left a gateway column plus a second membership model in the
-- database. It is kept as documentation only: every statement below is inside
-- a block comment and cannot be executed by psql.
--
-- Use schema/002-teams.sql and migrations/006-canonical-platform.sql instead.
--
-- Legacy reference (inert):
/*
CREATE TABLE IF NOT EXISTS teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  team_name varchar(100) NOT NULL,
  assigned_volunteer_id uuid REFERENCES users(id) ON DELETE SET NULL,
  payment_status varchar(20) NOT NULL DEFAULT 'PENDING'
    CHECK (payment_status IN ('PENDING','PAID','FAILED')),
  stripe_session_id varchar(255),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, team_name)
);

CREATE TABLE IF NOT EXISTS team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role varchar(20) NOT NULL CHECK (role IN ('LEADER','MEMBER')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, user_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_leader_per_team
  ON team_members (team_id) WHERE role = 'LEADER';

CREATE OR REPLACE FUNCTION enforce_max_two_members()
RETURNS trigger AS $$
BEGIN
  PERFORM 1 FROM teams WHERE id = NEW.team_id FOR UPDATE;
  IF (SELECT COUNT(*) FROM team_members WHERE team_id = NEW.team_id) >= 2 THEN
    RAISE EXCEPTION 'Team already has 2 members';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_max_two_members_insert ON team_members;
CREATE TRIGGER trg_max_two_members_insert
BEFORE INSERT ON team_members
FOR EACH ROW EXECUTE FUNCTION enforce_max_two_members();

CREATE OR REPLACE FUNCTION enforce_max_two_members_update()
RETURNS trigger AS $$
BEGIN
  IF NEW.team_id IS DISTINCT FROM OLD.team_id THEN
    PERFORM 1 FROM teams WHERE id = NEW.team_id FOR UPDATE;
    IF (SELECT COUNT(*) FROM team_members WHERE team_id = NEW.team_id) >= 2 THEN
      RAISE EXCEPTION 'Target team already has 2 members';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_max_two_members_update ON team_members;
CREATE TRIGGER trg_max_two_members_update
BEFORE UPDATE OF team_id ON team_members
FOR EACH ROW EXECUTE FUNCTION enforce_max_two_members_update();

CREATE TABLE IF NOT EXISTS team_join_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  requester_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status varchar(20) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING','ACCEPTED','REJECTED')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_pending_request_per_user_team
  ON team_join_requests (team_id, requester_id) WHERE status = 'PENDING';

CREATE OR REPLACE FUNCTION prevent_multi_team_per_event()
RETURNS trigger AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM team_members tm
    JOIN teams t ON t.id = tm.team_id
    WHERE tm.user_id = NEW.user_id
      AND t.event_id = (SELECT event_id FROM teams WHERE id = NEW.team_id)
      AND tm.team_id <> NEW.team_id
  ) THEN
    RAISE EXCEPTION 'User already in a team for this event';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_one_team_per_user_per_event ON team_members;
CREATE TRIGGER trg_one_team_per_user_per_event
BEFORE INSERT OR UPDATE ON team_members
FOR EACH ROW EXECUTE FUNCTION prevent_multi_team_per_event();
*/

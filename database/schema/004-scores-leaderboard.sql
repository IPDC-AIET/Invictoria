-- DB4 · manju — scores + privacy-safe leaderboard views. Apply last among owner files.
CREATE TABLE IF NOT EXISTS scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  round_id uuid NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  match_id uuid REFERENCES matches(id) ON DELETE CASCADE,
  criterion_id uuid NOT NULL REFERENCES round_criteria(id) ON DELETE RESTRICT,
  points numeric(10,2) NOT NULL CHECK (points >= 0),
  feedback text,
  awarded_by uuid REFERENCES admins(id) ON DELETE SET NULL,
  updated_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_by_admin_id uuid REFERENCES admins(id) ON DELETE SET NULL,
  marks integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_scores_canonical
  ON scores (
    team_id,
    round_id,
    coalesce(match_id, '00000000-0000-0000-0000-000000000000'::uuid),
    criterion_id
  );
CREATE INDEX IF NOT EXISTS idx_scores_points_round_team
  ON scores (round_id, team_id);

DROP TRIGGER IF EXISTS trg_scores_updated_at ON scores;
CREATE TRIGGER trg_scores_updated_at
BEFORE UPDATE ON scores
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

-- Public leaderboard: rank/team/status only. No exact scores.
DROP VIEW IF EXISTS leaderboard;

CREATE OR REPLACE VIEW leaderboard_public AS
WITH published_rounds AS (
  SELECT r.id, r.event_id
  FROM rounds r
  WHERE r.status = 'PUBLISHED'
),
team_round_totals AS (
  SELECT
    t.event_id,
    pr.id AS round_id,
    t.id AS team_id,
    t.name AS team_name,
    t.approval_status AS status,
    coalesce(sum(s.points), 0) AS total_points
  FROM teams t
  JOIN published_rounds pr ON pr.event_id = t.event_id
  LEFT JOIN scores s ON s.team_id = t.id AND s.round_id = pr.id
  GROUP BY t.event_id, pr.id, t.id, t.name, t.approval_status
)
SELECT
  event_id,
  round_id,
  rank() OVER (
    PARTITION BY event_id, round_id
    ORDER BY total_points DESC
  ) AS rank_position,
  team_id,
  team_name,
  status
FROM team_round_totals
ORDER BY event_id, round_id, rank_position, lower(team_name);

CREATE OR REPLACE VIEW leaderboard AS
SELECT
  event_id,
  round_id,
  rank_position,
  team_id,
  team_name,
  status
FROM leaderboard_public;

-- Exact-score view for backend role-filtered APIs only.
CREATE OR REPLACE VIEW authorized_scores AS
SELECT
  e.id AS event_id,
  s.round_id,
  s.team_id,
  t.name AS team_name,
  s.criterion_id,
  rc.label AS criterion_label,
  s.points,
  s.feedback,
  s.updated_at,
  s.updated_by_user_id,
  s.updated_by_admin_id
FROM scores s
JOIN teams t ON t.id = s.team_id
JOIN events e ON e.id = t.event_id
LEFT JOIN round_criteria rc ON rc.id = s.criterion_id;

-- DB4 · manju — scores + leaderboard. Apply last.
CREATE TABLE IF NOT EXISTS scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  round_id uuid NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  match_id uuid REFERENCES matches(id) ON DELETE CASCADE,
  criterion varchar(120) NOT NULL,
  marks integer NOT NULL CHECK (marks >= 0),
  awarded_by uuid REFERENCES admins(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, round_id, match_id, criterion)
);

CREATE OR REPLACE VIEW leaderboard AS
SELECT
  s.round_id,
  s.team_id,
  SUM(s.marks)::bigint AS total_marks,
  RANK() OVER (
    PARTITION BY s.round_id
    ORDER BY SUM(s.marks) DESC
  ) AS rank_position
FROM scores s
GROUP BY s.round_id, s.team_id;

CREATE INDEX IF NOT EXISTS idx_scores_round_team ON scores (round_id, team_id);
CREATE INDEX IF NOT EXISTS idx_scores_team ON scores (team_id);

-- Reference leaderboard query — owner DB2. Backend mirrors this in
-- backend/apps/scores/ranking.py. Ranks include only published rounds and
-- approved teams. Tie-break: total desc -> earlier rounds desc -> name asc.
WITH published_rounds AS (
  SELECT r.*
  FROM rounds r
  JOIN competitions c ON c.id = r.competition_id
  WHERE r.status = 'PUBLISHED' AND c.is_active = true
),
per_team AS (
  SELECT
    t.id AS team_id,
    t.name AS team_name,
    COALESCE(SUM(s.marks), 0) AS total_marks,
    ARRAY_AGG(COALESCE(s.marks, 0) ORDER BY pr.sequence)
      FILTER (WHERE pr.id IS NOT NULL) AS round_marks
  FROM teams t
  LEFT JOIN published_rounds pr ON true
  LEFT JOIN scores s ON s.team_id = t.id AND s.round_id = pr.id
  WHERE t.approval_status = 'APPROVED'
  GROUP BY t.id, t.name
)
SELECT
  DENSE_RANK() OVER (
    ORDER BY total_marks DESC, round_marks DESC
  ) AS rank,
  team_id,
  team_name,
  total_marks,
  round_marks
FROM per_team
ORDER BY rank, team_name;

-- DB4 · manju — scores + privacy-safe leaderboard views. Apply last among owner files.
--
-- The public view is derived from the exact-score tables but exposes only
-- rank/team/status. The exact-score view is a security_barrier view that fails
-- closed unless the request sets app.actor_admin_id or app.actor_user_id.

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

-- One authoritative uniqueness rule. coalesce() makes a NULL match_id and the
-- all-zero UUID sentinel mean the same thing, so the same criterion cannot be
-- duplicated through two different match representations.
DROP INDEX IF EXISTS uq_scores_canonical;
CREATE UNIQUE INDEX uq_scores_canonical
  ON scores (
    team_id,
    round_id,
    coalesce(match_id, '00000000-0000-0000-0000-000000000000'::uuid),
    criterion_id
  )
  WHERE criterion_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_scores_points_round_team
  ON scores (round_id, team_id);

DROP TRIGGER IF EXISTS trg_scores_updated_at ON scores;
CREATE TRIGGER trg_scores_updated_at
BEFORE UPDATE ON scores
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

-- Drop dependants first: CREATE OR REPLACE cannot change the column shape of
-- an older incompatible leaderboard view, and leaderboard depends on
-- leaderboard_public.
DROP VIEW IF EXISTS leaderboard;
DROP VIEW IF EXISTS leaderboard_public;
DROP VIEW IF EXISTS authorized_scores;

-- Public leaderboard: rank/team/status only. Ranking mirrors the backend
-- engine: weighted total, then active-criterion totals in weight/sort/key
-- order, then team name. Ties that are equal on every sort key share a rank.
CREATE VIEW leaderboard_public AS
WITH published_rounds AS (
  SELECT r.id, r.event_id
  FROM rounds r
  WHERE r.status = 'PUBLISHED'
),
team_round AS (
  SELECT
    t.event_id,
    pr.id AS round_id,
    t.id AS team_id,
    t.name AS team_name,
    t.approval_status AS status
  FROM teams t
  JOIN published_rounds pr ON pr.event_id = t.event_id
),
criterion_scores AS (
  SELECT
    tr.team_id,
    tr.round_id,
    rc.id AS criterion_id,
    rc.weight,
    rc.sort_order,
    rc.criterion_key,
    coalesce(sum(s.points), 0) AS criterion_points
  FROM team_round tr
  JOIN round_criteria rc
    ON rc.round_id = tr.round_id AND rc.is_active
  LEFT JOIN scores s
    ON s.team_id = tr.team_id
   AND s.round_id = tr.round_id
   AND s.criterion_id = rc.id
  GROUP BY tr.team_id, tr.round_id, rc.id, rc.weight, rc.sort_order, rc.criterion_key
),
team_round_totals AS (
  SELECT
    tr.event_id,
    tr.round_id,
    tr.team_id,
    tr.team_name,
    tr.status,
    coalesce(sum(cs.criterion_points * cs.weight), 0) AS weighted_total,
    coalesce(
      array_agg(
        cs.criterion_points
        ORDER BY cs.weight DESC, cs.sort_order, lower(cs.criterion_key)
      ) FILTER (WHERE cs.criterion_id IS NOT NULL),
      '{}'::numeric[]
    ) AS tie_values
  FROM team_round tr
  LEFT JOIN criterion_scores cs
    ON cs.team_id = tr.team_id AND cs.round_id = tr.round_id
  GROUP BY tr.event_id, tr.round_id, tr.team_id, tr.team_name, tr.status
)
SELECT
  event_id,
  round_id,
  rank() OVER (
    PARTITION BY event_id, round_id
    ORDER BY weighted_total DESC, tie_values DESC
  ) AS rank_position,
  team_id,
  team_name,
  status
FROM team_round_totals
ORDER BY event_id, round_id, rank_position, lower(team_name);

CREATE VIEW leaderboard AS
SELECT
  event_id,
  round_id,
  rank_position,
  team_id,
  team_name,
  status
FROM leaderboard_public;

-- Exact scores: security_barrier keeps optimizer-pushed predicates from
-- becoming an oracle. No session actor => zero rows (fail closed).
CREATE VIEW authorized_scores WITH (security_barrier = true) AS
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
LEFT JOIN round_criteria rc ON rc.id = s.criterion_id
WHERE invictoria_actor_is_admin()
   OR EXISTS (
     SELECT 1
     FROM teams vt
     WHERE vt.id = s.team_id
       AND (
         vt.leader_id = invictoria_actor_user_id()
         OR vt.member_2_id = invictoria_actor_user_id()
         OR vt.assigned_volunteer_id = invictoria_actor_user_id()
       )
   );

COMMENT ON VIEW authorized_scores IS
  'Exact scores. Requires app.actor_admin_id (admin) or app.actor_user_id '
  '(team leader, member 2, or assigned volunteer). No actor returns no rows.';

-- DB4 · manju — public leaderboard read query.
-- Exact scores are intentionally excluded. Use backend role-filtered APIs
-- against authorized_scores when exact score visibility is required.
SELECT
  event_id,
  round_id,
  rank_position,
  team_id,
  team_name,
  status
FROM leaderboard_public
ORDER BY event_id, round_id, rank_position, lower(team_name);

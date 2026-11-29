-- DB4 · manju — leaderboard read query.
SELECT
  round_id,
  team_id,
  total_marks,
  rank_position
FROM leaderboard
ORDER BY round_id, rank_position, team_id;

-- Performance indexes — owner DB3. Apply last.
CREATE INDEX IF NOT EXISTS idx_scores_round_team ON scores (round_id, team_id);
CREATE INDEX IF NOT EXISTS idx_scores_team ON scores (team_id);
CREATE INDEX IF NOT EXISTS idx_rounds_competition_status
  ON rounds (competition_id, status, sequence);
CREATE INDEX IF NOT EXISTS idx_announcements_status_published
  ON announcements (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_teams_approval_status ON teams (approval_status);
CREATE INDEX IF NOT EXISTS idx_payments_order_status ON payments (order_id, status);

ANALYZE scores;
ANALYZE rounds;
ANALYZE announcements;

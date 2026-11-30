-- Performance indexes -- database team (project-owner assigned). Apply after migrations/006-canonical-platform.sql.
-- Unique and filtering indexes for the canonical schema are created in 006.
-- This file contains only maintenance/index work that is safe to run last.

-- idx_announcements_status_published is already created in
-- schema/002-announcements.sql; do not redefine it here.

-- ============================================================
-- LOW-PRIORITY AUDIT FIXES (items 8.2 - 8.7)
-- ============================================================

-- 8.2  rounds.topic_id had no index; full scan on join from rounds to topics.
CREATE INDEX IF NOT EXISTS idx_rounds_topic_id
  ON rounds (topic_id)
  WHERE topic_id IS NOT NULL;

-- 8.3  matches(round_id, status) composite -- previously only single-column idx_matches_round.
CREATE INDEX IF NOT EXISTS idx_matches_round_status
  ON matches (round_id, status);

-- 8.4  member_payments full (event_id, user_id) -- the partial unique index covered
--      active rows only; queries that include REJECTED rows bypassed it.
CREATE INDEX IF NOT EXISTS idx_member_payments_event_user
  ON member_payments (event_id, user_id);

-- 8.5  scores.criterion_id -- queries filtering by criterion only had no targeted index.
CREATE INDEX IF NOT EXISTS idx_scores_criterion_id
  ON scores (criterion_id);

-- 8.6  audit_logs.target_user_id -- "show all actions on this user" required a full scan.
CREATE INDEX IF NOT EXISTS idx_audit_logs_target_user
  ON audit_logs (target_user_id, created_at DESC)
  WHERE target_user_id IS NOT NULL;

-- 8.7  notifications.related_id -- finding notifications for a join request or payment
--      required a full table scan.
CREATE INDEX IF NOT EXISTS idx_notifications_related_id
  ON notifications (related_id)
  WHERE related_id IS NOT NULL;

-- ============================================================
-- ANALYZE
-- ============================================================

ANALYZE users;
ANALYZE admins;
ANALYZE events;
ANALYZE teams;
ANALYZE team_join_requests;
ANALYZE member_payments;
ANALYZE rounds;
ANALYZE scores;
ANALYZE announcements;
ANALYZE notifications;
ANALYZE audit_logs;

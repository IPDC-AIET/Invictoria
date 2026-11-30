-- Performance indexes — database team (project-owner assigned). Apply after migrations/006-canonical-platform.sql.
-- Unique and filtering indexes for the canonical schema are created in 006.
-- This file contains only maintenance/index work that is safe to run last.

-- idx_announcements_status_published is already created in
-- schema/002-announcements.sql; do not redefine it here.

ANALYZE users;
ANALYZE admins;
ANALYZE events;
ANALYZE teams;
ANALYZE team_join_requests;
ANALYZE member_payments;
ANALYZE rounds;
ANALYZE scores;
ANALYZE announcements;

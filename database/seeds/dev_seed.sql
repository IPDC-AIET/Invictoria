-- Dev seed data — owner DB3. DEV ONLY. Apply after schema files.
-- Prerequisite: D1 has created users captain@example.com (TEAM_USER) and
-- admin@example.com (ADMIN) via the agreed process. Rerunnable (ON CONFLICT).

INSERT INTO competitions (name, description, registration_fee_paise, currency, starts_at, ends_at, is_active)
SELECT 'Invictoria Debate 2026', 'Dev seed competition', 49900, 'INR', now(), now() + interval '2 days', true
WHERE NOT EXISTS (SELECT 1 FROM competitions WHERE name = 'Invictoria Debate 2026');

INSERT INTO rounds (competition_id, name, sequence, description, starts_at, ends_at, status, published_at)
SELECT c.id, 'Preliminary', 1, 'Opening round', now(), now() + interval '1 hour', 'PUBLISHED', now()
FROM competitions c WHERE c.name = 'Invictoria Debate 2026'
ON CONFLICT (competition_id, sequence) DO NOTHING;

INSERT INTO rounds (competition_id, name, sequence, description, starts_at, ends_at, status, published_at)
SELECT c.id, 'Semi Final', 2, 'Middle round', now() + interval '2 hours', now() + interval '3 hours', 'PUBLISHED', now()
FROM competitions c WHERE c.name = 'Invictoria Debate 2026'
ON CONFLICT (competition_id, sequence) DO NOTHING;

INSERT INTO rounds (competition_id, name, sequence, description, starts_at, ends_at, status, published_at)
SELECT c.id, 'Final', 3, 'Final round', now() + interval '4 hours', now() + interval '5 hours', 'PUBLISHED', now()
FROM competitions c WHERE c.name = 'Invictoria Debate 2026'
ON CONFLICT (competition_id, sequence) DO NOTHING;

-- One DRAFT round to verify it is hidden from TEAM_USER.
INSERT INTO rounds (competition_id, name, sequence, description, status)
SELECT c.id, 'Unpublished Practice', 4, 'Draft only', 'DRAFT'
FROM competitions c WHERE c.name = 'Invictoria Debate 2026'
ON CONFLICT (competition_id, sequence) DO NOTHING;

INSERT INTO score_criteria (round_id, name, max_marks)
SELECT r.id, 'Content', 40 FROM rounds r
JOIN competitions c ON c.id = r.competition_id
WHERE c.name = 'Invictoria Debate 2026' AND r.sequence <= 3
ON CONFLICT (round_id, name) DO NOTHING;

INSERT INTO score_criteria (round_id, name, max_marks)
SELECT r.id, 'Delivery', 30 FROM rounds r
JOIN competitions c ON c.id = r.competition_id
WHERE c.name = 'Invictoria Debate 2026' AND r.sequence <= 3
ON CONFLICT (round_id, name) DO NOTHING;

-- Sample teams: approved+paid, pending+paid, approved+unpaid.
INSERT INTO teams (name, institution, team_size, created_by, approval_status)
SELECT 'Null Pointers', 'ABC College', 1, u.id, 'APPROVED'
FROM users u WHERE u.email = 'captain@example.com'
ON CONFLICT (name) DO NOTHING;

INSERT INTO team_members (team_id, name, email, is_leader)
SELECT t.id, 'Captain', u.email, true
FROM teams t JOIN users u ON u.email = 'captain@example.com'
WHERE t.name = 'Null Pointers'
ON CONFLICT (team_id, email) DO NOTHING;

INSERT INTO announcements (title, body, status, published_at, created_by)
SELECT 'Welcome to Invictoria', 'Round schedule is now live.', 'PUBLISHED', now(), u.id
FROM users u WHERE u.email = 'admin@example.com'
AND NOT EXISTS (SELECT 1 FROM announcements WHERE title = 'Welcome to Invictoria');

INSERT INTO announcements (title, body, status, published_at, created_by)
SELECT 'Draft notice', 'Internal only - should not appear for teams.', 'DRAFT', NULL, u.id
FROM users u WHERE u.email = 'admin@example.com'
AND NOT EXISTS (SELECT 1 FROM announcements WHERE title = 'Draft notice');

-- Note: payment rows are created by D3's test-mode flow, not seeded here.

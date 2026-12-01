-- Canonical demo seed â€” CR-005. Apply only to local/shared development databases.
-- PostgreSQL 15+. Apply after schema files and migrations/006-canonical-platform.sql.
-- All identities and data below are fictional. No real payment screenshots passwords are included.
-- Re-running this file is safe: rows use fixed UUIDs and ON CONFLICT DO NOTHING.

-- Demo password for every account below: DemoPass123!
-- Django hash generated locally with PBKDF2_SHA256 (1,000,000 iterations).
--
-- SAFETY: this seed is refused unless the operator explicitly opts in on a
-- disposable development database, e.g.
--   psql -v ON_ERROR_STOP=1 \
--     -c "SET app.invictoria_allow_demo_seed = 'on'" \
--     -f database/seeds/001-canonical-demo.sql
-- Run as a member of invictoria_maintainer (or as a superuser) so the
-- historical rows below can bypass the server-time enforcement triggers.
-- Identity, score, certificate and audit writes use ON CONFLICT DO NOTHING;
-- payment-config demo details are only filled when currently empty.
DO $$
BEGIN
  IF current_setting('app.invictoria_allow_demo_seed', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'Demo seed refused: set app.invictoria_allow_demo_seed = on only on a disposable development database';
  END IF;
END
$$;

-- The rows below are intentionally historical (past event dates). Mark the
-- session as a maintainer migration so enforcement triggers allow them.
SET app.invictoria_system_write = 'on';

-- ---------------------------------------------------------------------------
-- Admin identities (separate from participants)
-- ---------------------------------------------------------------------------

INSERT INTO admins (
  id, email, password_hash, full_name, role, is_active, created_at, updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000001',
    'superadmin@invictoria.demo',
    'pbkdf2_sha256$1000000$Z7sWHjjzFXKxvE6NPhDQSC$QGwW1emYQOYcWKFdx3y3fmDolQrdH7333MGMZ6gQB14=',
    'Demo Super Admin',
    'SUPER_ADMIN',
    true,
    now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    'admin@invictoria.demo',
    'pbkdf2_sha256$1000000$Z7sWHjjzFXKxvE6NPhDQSC$QGwW1emYQOYcWKFdx3y3fmDolQrdH7333MGMZ6gQB14=',
    'Demo Admin',
    'ADMIN',
    true,
    now(), now()
  )
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Participant, volunteer and spectator identities
-- ---------------------------------------------------------------------------

INSERT INTO users (
  id, email, full_name, usn, department, contact_number,
  password_hash, role, is_active, created_at, updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000010',
    'volunteer@invictoria.demo', 'Demo Volunteer', 'DEMO-VOL-001', 'Computer Science',
    '9000000010',
    'pbkdf2_sha256$1000000$Z7sWHjjzFXKxvE6NPhDQSC$QGwW1emYQOYcWKFdx3y3fmDolQrdH7333MGMZ6gQB14=',
    'VOLUNTEER', true, now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000011',
    'leader@invictoria.demo', 'Demo Leader', 'DEMO-LED-001', 'Computer Science',
    '9000000011',
    'pbkdf2_sha256$1000000$Z7sWHjjzFXKxvE6NPhDQSC$QGwW1emYQOYcWKFdx3y3fmDolQrdH7333MGMZ6gQB14=',
    'PARTICIPANT', true, now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000012',
    'member@invictoria.demo', 'Demo Member Two', 'DEMO-MEM-002', 'Electronics',
    '9000000012',
    'pbkdf2_sha256$1000000$Z7sWHjjzFXKxvE6NPhDQSC$QGwW1emYQOYcWKFdx3y3fmDolQrdH7333MGMZ6gQB14=',
    'PARTICIPANT', true, now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000013',
    'solo@invictoria.demo', 'Demo Solo Leader', 'DEMO-SOL-001', 'Mechanical',
    '9000000013',
    'pbkdf2_sha256$1000000$Z7sWHjjzFXKxvE6NPhDQSC$QGwW1emYQOYcWKFdx3y3fmDolQrdH7333MGMZ6gQB14=',
    'PARTICIPANT', true, now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000014',
    'requester@invictoria.demo', 'Demo Join Requester', 'DEMO-REQ-001', 'Civil',
    '9000000014',
    'pbkdf2_sha256$1000000$Z7sWHjjzFXKxvE6NPhDQSC$QGwW1emYQOYcWKFdx3y3fmDolQrdH7333MGMZ6gQB14=',
    'USER', true, now(), now()
  )
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Event and server-managed QR/payment configuration
-- ---------------------------------------------------------------------------

INSERT INTO events (
  id, title, description, venue, starts_at, ends_at,
  registration_closes_at, is_completed, currency, created_at, updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000100',
    'IPDC Demo Debate Fest',
    'Fictional local development event with two published rounds.',
    'Demo Auditorium, Block A',
    '2025-12-04 09:00:00+05:30',
    '2025-12-05 18:00:00+05:30',
    '2025-12-01 23:59:00+05:30',
    true,
    'INR',
    now(), now()
  )
ON CONFLICT (id) DO NOTHING;

-- The event trigger creates these rows on first insert. Fill demo QR/payee
-- details only where empty; never overwrite configured amounts or active flags.
INSERT INTO payment_config (
  id, event_id, payment_type, amount_paise, currency,
  qr_image_path, payee_upi_id, payee_name, is_active, created_at, updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000f00',
    '00000000-0000-4000-8000-000000000100',
    'SOLO', 5000, 'INR',
    '/media/demo/qr/invictoria-demo-qr.png', 'invictoria-demo@upi', 'Invictoria Demo',
    true, now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000f01',
    '00000000-0000-4000-8000-000000000100',
    'PAIR_TOTAL', 10000, 'INR',
    '/media/demo/qr/invictoria-demo-qr.png', 'invictoria-demo@upi', 'Invictoria Demo',
    true, now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000f02',
    '00000000-0000-4000-8000-000000000100',
    'JOINER', 5000, 'INR',
    '/media/demo/qr/invictoria-demo-qr.png', 'invictoria-demo@upi', 'Invictoria Demo',
    true, now(), now()
  )
ON CONFLICT (event_id, payment_type) DO UPDATE SET
  qr_image_path = coalesce(payment_config.qr_image_path, EXCLUDED.qr_image_path),
  payee_upi_id = coalesce(payment_config.payee_upi_id, EXCLUDED.payee_upi_id),
  payee_name = coalesce(payment_config.payee_name, EXCLUDED.payee_name);

-- ---------------------------------------------------------------------------
-- Topic, teams and a pending join request
-- ---------------------------------------------------------------------------

INSERT INTO topics (
  id, event_id, title, description, status, created_by, published_at, created_at, updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000200',
    '00000000-0000-4000-8000-000000000100',
    'Democracy and Accountability',
    'Demo topic used by both published rounds.',
    'PUBLISHED'::topic_status,
    '00000000-0000-4000-8000-000000000002',
    '2025-11-20 10:00:00+05:30',
    now(), now()
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO teams (
  id, event_id, name, institution, team_size,
  leader_id, member_2_id, assigned_volunteer_id,
  approval_status, reviewed_by, reviewed_at, created_at, updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000300',
    '00000000-0000-4000-8000-000000000100',
    'Alpha Debaters', 'Demo University', 2,
    '00000000-0000-4000-8000-000000000011',
    '00000000-0000-4000-8000-000000000012',
    '00000000-0000-4000-8000-000000000010',
    'APPROVED'::approval_status,
    '00000000-0000-4000-8000-000000000002',
    '2025-11-25 12:00:00+05:30',
    now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000301',
    '00000000-0000-4000-8000-000000000100',
    'Beta Solo', 'Demo College', 1,
    '00000000-0000-4000-8000-000000000013',
    NULL,
    '00000000-0000-4000-8000-000000000010',
    'PENDING'::approval_status,
    NULL, NULL,
    now(), now()
  )
ON CONFLICT (id) DO NOTHING;

-- DO NOTHING avoids re-firing the full-team guard if this seed is rerun after
-- the request has been accepted.
INSERT INTO team_join_requests (
  id, team_id, event_id, requester_id, status, created_at, updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000400',
    '00000000-0000-4000-8000-000000000301',
    '00000000-0000-4000-8000-000000000100',
    '00000000-0000-4000-8000-000000000014',
    'PENDING',
    now(), now()
  )
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Rounds, criteria and a demo match
-- ---------------------------------------------------------------------------

INSERT INTO rounds (
  id, event_id, topic_id, name, sequence, description,
  starts_at, ends_at, status, published_at, is_scoring_open, created_at, updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000500',
    '00000000-0000-4000-8000-000000000100',
    '00000000-0000-4000-8000-000000000200',
    'Preliminary Round', 1, 'Demo preliminary debate round.',
    '2025-12-04 10:00:00+05:30', '2025-12-04 13:00:00+05:30',
    'PUBLISHED'::round_status, '2025-11-20 10:00:00+05:30', false, now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000501',
    '00000000-0000-4000-8000-000000000100',
    '00000000-0000-4000-8000-000000000200',
    'Final Round', 2, 'Demo final debate round.',
    '2025-12-05 15:00:00+05:30', '2025-12-05 17:00:00+05:30',
    'PUBLISHED'::round_status, '2025-11-20 10:00:00+05:30', false, now(), now()
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO round_criteria (
  id, round_id, criterion_key, label, max_score, weight, sort_order, is_active,
  created_at, updated_at
)
VALUES
  ('00000000-0000-4000-8000-000000000600', '00000000-0000-4000-8000-000000000500', 'speaking', 'Speaking', 20.00, 1.00, 0, true, now(), now()),
  ('00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-000000000500', 'content', 'Content', 20.00, 1.00, 1, true, now(), now()),
  ('00000000-0000-4000-8000-000000000602', '00000000-0000-4000-8000-000000000500', 'rebuttal', 'Rebuttal', 10.00, 1.00, 2, true, now(), now()),
  ('00000000-0000-4000-8000-000000000603', '00000000-0000-4000-8000-000000000501', 'analysis', 'Analysis', 25.00, 1.00, 0, true, now(), now()),
  ('00000000-0000-4000-8000-000000000604', '00000000-0000-4000-8000-000000000501', 'presentation', 'Presentation', 25.00, 1.00, 1, true, now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO matches (
  id, round_id, team_a_id, team_b_id, scheduled_at, status, winner_team_id,
  created_at, updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000700',
    '00000000-0000-4000-8000-000000000501',
    '00000000-0000-4000-8000-000000000300',
    '00000000-0000-4000-8000-000000000301',
    '2025-12-05 15:00:00+05:30',
    'COMPLETED'::match_status,
    '00000000-0000-4000-8000-000000000300',
    now(), now()
  )
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Criterion-level scores. Public views expose ranks only; exact rows are here.
-- ---------------------------------------------------------------------------

INSERT INTO scores (
  id, team_id, round_id, match_id, criterion_id, points, feedback,
  awarded_by, updated_by_admin_id, marks, created_at, updated_at
)
VALUES
  ('00000000-0000-4000-8000-000000000800', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000500', NULL, '00000000-0000-4000-8000-000000000600', 18.00, 'Strong opening.', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', NULL, now(), now()),
  ('00000000-0000-4000-8000-000000000801', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000500', NULL, '00000000-0000-4000-8000-000000000601', 19.00, 'Clear structure.', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', NULL, now(), now()),
  ('00000000-0000-4000-8000-000000000802', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000500', NULL, '00000000-0000-4000-8000-000000000602', 9.00, 'Good rebuttals.', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', NULL, now(), now()),
  ('00000000-0000-4000-8000-000000000803', '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000500', NULL, '00000000-0000-4000-8000-000000000600', 15.00, 'Steady delivery.', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', NULL, now(), now()),
  ('00000000-0000-4000-8000-000000000804', '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000500', NULL, '00000000-0000-4000-8000-000000000601', 16.00, 'Needs more evidence.', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', NULL, now(), now()),
  ('00000000-0000-4000-8000-000000000805', '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000500', NULL, '00000000-0000-4000-8000-000000000602', 8.00, 'Limited rebuttal.', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', NULL, now(), now()),
  ('00000000-0000-4000-8000-000000000806', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000700', '00000000-0000-4000-8000-000000000603', 24.00, 'Strong analysis.', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', NULL, now(), now()),
  ('00000000-0000-4000-8000-000000000807', '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000700', '00000000-0000-4000-8000-000000000603', 20.00, 'Clear but brief.', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', NULL, now(), now())
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Manual payment proofs. One leader PAIR_TOTAL proof verifies both members.
-- ---------------------------------------------------------------------------

INSERT INTO member_payments (
  id, event_id, team_id, user_id, amount_paise, currency,
  payment_type, proof_amount_paise, proof_owner_user_id,
  status, proof_path, payment_reference, submitted_at,
  reviewed_at, reviewed_by_admin_id, rejection_reason, created_at, updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000900',
    '00000000-0000-4000-8000-000000000100',
    '00000000-0000-4000-8000-000000000300',
    '00000000-0000-4000-8000-000000000011',
    5000, 'INR', 'PAIR_TOTAL', 10000,
    '00000000-0000-4000-8000-000000000011',
    'VERIFIED', '/demo-proofs/pair-alpha-100.png', 'DEMO-PAIR-100',
    '2025-11-26 10:00:00+05:30',
    '2025-11-26 11:00:00+05:30',
    '00000000-0000-4000-8000-000000000002',
    NULL, now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000901',
    '00000000-0000-4000-8000-000000000100',
    '00000000-0000-4000-8000-000000000300',
    '00000000-0000-4000-8000-000000000012',
    5000, 'INR', 'JOINER', 10000,
    '00000000-0000-4000-8000-000000000011',
    'VERIFIED', '/demo-proofs/pair-alpha-100.png', 'DEMO-PAIR-100',
    '2025-11-26 10:00:00+05:30',
    '2025-11-26 11:00:00+05:30',
    '00000000-0000-4000-8000-000000000002',
    NULL, now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000902',
    '00000000-0000-4000-8000-000000000100',
    '00000000-0000-4000-8000-000000000301',
    '00000000-0000-4000-8000-000000000013',
    5000, 'INR', 'SOLO', 5000,
    '00000000-0000-4000-8000-000000000013',
    'REJECTED', '/demo-proofs/solo-beta-unreadable.png', 'DEMO-SOLO-BAD',
    '2025-11-27 09:00:00+05:30',
    '2025-11-27 10:00:00+05:30',
    '00000000-0000-4000-8000-000000000002',
    'Screenshot was unreadable; please resubmit.',
    now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000903',
    '00000000-0000-4000-8000-000000000100',
    '00000000-0000-4000-8000-000000000301',
    '00000000-0000-4000-8000-000000000013',
    5000, 'INR', 'SOLO', 5000,
    '00000000-0000-4000-8000-000000000013',
    'SUBMITTED', '/demo-proofs/solo-beta-resubmitted.png', 'DEMO-SOLO-50',
    '2025-11-28 09:00:00+05:30',
    NULL, NULL, NULL,
    now(), now()
  )
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Notification inbox
-- ---------------------------------------------------------------------------

INSERT INTO notifications (
  id, user_id, event_id, type, title, body, related_id, is_read, created_at
)
VALUES
  ('00000000-0000-4000-8000-000000000a00', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000100', 'JOIN_REQUEST', 'New join request', 'A user wants to join Beta Solo.', '00000000-0000-4000-8000-000000000400', false, now()),
  ('00000000-0000-4000-8000-000000000a01', '00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000100', 'JOIN_REQUEST', 'Request submitted', 'Your request to join Beta Solo is pending review.', '00000000-0000-4000-8000-000000000400', false, now()),
  ('00000000-0000-4000-8000-000000000a02', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000100', 'PAYMENT', 'Pair payment verified', 'The â‚¹100 pair proof for Alpha Debaters was verified.', '00000000-0000-4000-8000-000000000900', true, now()),
  ('00000000-0000-4000-8000-000000000a03', '00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000100', 'PAYMENT', 'Pair payment verified', 'The leader proof has marked your payment as verified.', '00000000-0000-4000-8000-000000000901', true, now()),
  ('00000000-0000-4000-8000-000000000a04', '00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000100', 'PAYMENT', 'Proof rejected', 'Your first proof was rejected. Please resubmit.', '00000000-0000-4000-8000-000000000902', false, now()),
  ('00000000-0000-4000-8000-000000000a05', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000100', 'SCORE', 'Score updated', 'A score was recorded for Preliminary Round.', '00000000-0000-4000-8000-000000000300', false, now()),
  ('00000000-0000-4000-8000-000000000a06', '00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000100', 'CERTIFICATE', 'Certificate available', 'Your participation certificate is ready.', '00000000-0000-4000-8000-000000000b01', false, now()),
  ('00000000-0000-4000-8000-000000000a07', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000100', 'VOLUNTEER_ASSIGNMENT', 'Team assigned', 'You were assigned to Alpha Debaters and Beta Solo.', '00000000-0000-4000-8000-000000000300', false, now())
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Participation-only certificates
-- ---------------------------------------------------------------------------

INSERT INTO certificates (
  id, user_id, event_id, team_id, verification_code, achievement_label,
  issued_at, created_at
)
VALUES
  ('00000000-0000-4000-8000-000000000b00', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000300', 'INV-DEMO-CERT-0001', 'Participation', '2025-12-05 18:30:00+05:30', now()),
  ('00000000-0000-4000-8000-000000000b01', '00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000300', 'INV-DEMO-CERT-0002', 'Participation', '2025-12-05 18:30:00+05:30', now())
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Audit trail
-- ---------------------------------------------------------------------------

INSERT INTO audit_logs (
  id, actor_admin_id, action, target_team_id, target_user_id, changes_json,
  actor_source, created_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000c00',
    '00000000-0000-4000-8000-000000000002',
    'PAYMENT_VERIFIED',
    '00000000-0000-4000-8000-000000000300',
    '00000000-0000-4000-8000-000000000011',
    '{"from":"SUBMITTED","to":"VERIFIED","proof":"DEMO-PAIR-100"}'::jsonb,
    'UNKNOWN', now()
  ),
  (
    '00000000-0000-4000-8000-000000000c01',
    '00000000-0000-4000-8000-000000000002',
    'SCORE_UPDATED',
    '00000000-0000-4000-8000-000000000300',
    NULL,
    '{"round":"Preliminary Round","criterion":"Speaking","from":16,"to":18}'::jsonb,
    'UNKNOWN', now()
  ),
  (
    '00000000-0000-4000-8000-000000000c02',
    '00000000-0000-4000-8000-000000000002',
    'JOIN_REQUEST_ACCEPTED',
    '00000000-0000-4000-8000-000000000300',
    '00000000-0000-4000-8000-000000000012',
    '{"status":"ACCEPTED","team_size":2}'::jsonb,
    'UNKNOWN', now()
  ),
  (
    '00000000-0000-4000-8000-000000000c03',
    '00000000-0000-4000-8000-000000000001',
    'ADMIN_ROLE_UPDATED',
    NULL,
    '00000000-0000-4000-8000-000000000010',
    '{"from":"USER","to":"VOLUNTEER"}'::jsonb,
    'UNKNOWN', now()
  )
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Chatbot static FAQs. Backend adds live event/round/announcement context.
-- ---------------------------------------------------------------------------

INSERT INTO chatbot_faqs (id, question, answer, category, is_active, created_at, updated_at)
VALUES
  ('00000000-0000-4000-8000-000000000d00', 'How do I register?', 'Create an account, complete your profile, then create or join a two-member team.', 'registration', true, now(), now()),
  ('00000000-0000-4000-8000-000000000d01', 'How do I pay the fee?', 'Upload a payment screenshot from the payments page. An admin verifies it manually; no online gateway is used.', 'payment', true, now(), now()),
  ('00000000-0000-4000-8000-000000000d02', 'Can one volunteer handle many teams?', 'Yes. An admin can assign the same volunteer to multiple teams.', 'teams', true, now(), now()),
  ('00000000-0000-4000-8000-000000000d03', 'Can everyone see exact scores?', 'No. Public leaderboards show ranks only. Exact scores are available only through authorized backend endpoints.', 'scores', true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Announcements: one admin-authored and one volunteer-authored
-- ---------------------------------------------------------------------------

INSERT INTO announcements (
  id, title, body, status, published_at,
  author_user_id, author_admin_id, created_by, event_id, audience,
  created_at, updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000e00',
    'Demo results are live',
    'The published leaderboard now shows ranks for both demo rounds.',
    'PUBLISHED', '2025-12-05 18:00:00+05:30',
    NULL, '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000100', 'EVENT',
    now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000e01',
    'Venue reminder',
    'Please report to the demo auditorium 30 minutes before your round.',
    'PUBLISHED', '2025-12-04 08:00:00+05:30',
    '00000000-0000-4000-8000-000000000010', NULL, NULL,
    NULL, 'ALL',
    now(), now()
  )
ON CONFLICT (id) DO NOTHING;

ANALYZE users;
ANALYZE admins;
ANALYZE events;
ANALYZE payment_config;
ANALYZE teams;
ANALYZE team_join_requests;
ANALYZE rounds;
ANALYZE round_criteria;
ANALYZE matches;
ANALYZE scores;
ANALYZE member_payments;
ANALYZE notifications;
ANALYZE certificates;
ANALYZE audit_logs;
ANALYZE chatbot_faqs;
ANALYZE announcements;

-- Leave the session clean for any following statements.
RESET app.invictoria_system_write;
RESET app.invictoria_allow_demo_seed;

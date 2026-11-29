-- Migration 004: Correct payment schema (Problem A/B/C)
-- Apply after 001-core.sql, 002-competition.sql, 003-indexes.sql.
-- Reversible where practical. Do not run destructive steps without reviewing reports.

-- ===== Pre-flight consistency checks (report only) =====
-- 1. Payments whose team_id disagrees with their order's team_id:
-- SELECT p.id, p.team_id AS payment_team, po.team_id AS order_team
-- FROM payments p JOIN payment_orders po ON po.id = p.order_id
-- WHERE p.team_id <> po.team_id;

-- 2. Orders with more than one SUCCESS payment:
-- SELECT order_id, COUNT(*) FROM payments WHERE status='SUCCESS' GROUP BY order_id HAVING COUNT(*)>1;

-- 3. Duplicate non-null Razorpay payment IDs:
-- SELECT razorpay_payment_id, COUNT(*) FROM payments
-- WHERE razorpay_payment_id IS NOT NULL GROUP BY razorpay_payment_id HAVING COUNT(*)>1;

-- ===== Apply changes =====

-- Problem A: drop duplicate team_id from payments (after verifying consistency).
ALTER TABLE payments DROP COLUMN IF EXISTS team_id;

-- Problem B: remove UNIQUE on order_id.
ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_order_id_key;
-- ensure FK still present (re-add if missing)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'payments_order_id_fkey'
  ) THEN
    ALTER TABLE payments
      ADD CONSTRAINT payments_order_id_fkey
      FOREIGN KEY (order_id) REFERENCES payment_orders(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Problem C: allow NULL razorpay_payment_id, keep uniqueness for non-NULL.
ALTER TABLE payments ALTER COLUMN razorpay_payment_id DROP NOT NULL;

-- Partial unique index: only one SUCCESS per order.
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_successful_payment_per_order
  ON payments (order_id)
  WHERE status = 'SUCCESS';

-- Replace team-based payment index with order-based index.
DROP INDEX IF EXISTS idx_payments_team_status;
CREATE INDEX IF NOT EXISTS idx_payments_order_status ON payments (order_id, status);

-- ===== Rollback (manual) =====
-- ALTER TABLE payments ADD COLUMN team_id uuid REFERENCES teams(id);
-- UPDATE payments p SET team_id = po.team_id FROM payment_orders po WHERE po.id = p.order_id;
-- ALTER TABLE payments ALTER COLUMN razorpay_payment_id SET NOT NULL;
-- (Re-adding UNIQUE on order_id is NOT recommended; would break multiple attempts.)
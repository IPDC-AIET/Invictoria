-- Performance indexes — owner DB3. Apply last.
-- Only indexes not already created by other schema files are listed here.
CREATE INDEX IF NOT EXISTS idx_announcements_status_published
  ON announcements (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_order_status ON payments (order_id, status);

ANALYZE announcements;
ANALYZE scores;
ANALYZE rounds;
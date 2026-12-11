-- 0005: Payment integrity
-- One enrollment per payment. Lets payment activation stay idempotent and
-- race-safe on D1, where Prisma `$transaction` is not atomic.
--
-- Before applying to an existing database, confirm there are no duplicates:
--   SELECT payment_id, COUNT(*) FROM enrollments
--   WHERE payment_id IS NOT NULL GROUP BY payment_id HAVING COUNT(*) > 1;
-- (SQLite unique indexes allow multiple NULLs, so manual grants are unaffected.)
CREATE UNIQUE INDEX IF NOT EXISTS "enrollments_payment_id_key" ON "enrollments"("payment_id");

-- Speeds up the coupon "pending checkout" check in create-order.
CREATE INDEX IF NOT EXISTS "payments_coupon_id_status_created_at_idx"
  ON "payments"("coupon_id", "status", "created_at");

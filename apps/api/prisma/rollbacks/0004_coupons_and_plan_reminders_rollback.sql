-- Manual rollback for 0004_coupons_and_plan_reminders.sql (kept outside prisma/migrations)
ALTER TABLE "users" DROP COLUMN "plan_reminder_sent_at";
DROP INDEX IF EXISTS "payments_coupon_id_idx";
ALTER TABLE "payments" DROP COLUMN "coupon_id";
DROP TABLE IF EXISTS "coupons";

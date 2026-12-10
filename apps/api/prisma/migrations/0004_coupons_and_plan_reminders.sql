-- Coupons (admin-issued, optionally locked to one user / one package)
-- + plan-reminder tracking for users who signed up but never bought a plan.

CREATE TABLE "coupons" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "discount_type" TEXT NOT NULL DEFAULT 'percent',
    "discount_value" REAL NOT NULL,
    "assigned_user_id" TEXT,
    "package_id" TEXT,
    "max_redemptions" INTEGER NOT NULL DEFAULT 1,
    "redemption_count" INTEGER NOT NULL DEFAULT 0,
    "expires_at" DATETIME,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "email_sent_at" DATETIME,
    "created_by" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "coupons_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "coupons_package_id_fkey" FOREIGN KEY ("package_id") REFERENCES "packages" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "coupons_code_key" ON "coupons"("code");
CREATE INDEX "coupons_assigned_user_id_idx" ON "coupons"("assigned_user_id");

ALTER TABLE "payments" ADD COLUMN "coupon_id" TEXT REFERENCES "coupons" ("id") ON DELETE SET NULL;
CREATE INDEX "payments_coupon_id_idx" ON "payments"("coupon_id");

ALTER TABLE "users" ADD COLUMN "plan_reminder_sent_at" DATETIME;

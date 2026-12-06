-- Additive & idempotent migration for Package Tier Access Controls
-- Allows Admin to configure per-package vendor category access, social handle visibility, and CSV export.

ALTER TABLE "packages" ADD COLUMN "bundle_label" TEXT;
ALTER TABLE "packages" ADD COLUMN "unlock_all_categories" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "packages" ADD COLUMN "included_category_ids_json" TEXT;
ALTER TABLE "packages" ADD COLUMN "include_marketing_social" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "packages" ADD COLUMN "allow_csv_export" INTEGER NOT NULL DEFAULT 1;

-- Backfill standard 3-tier access defaults (non-destructive if customized later)
UPDATE "packages"
SET
  "bundle_label" = COALESCE("bundle_label", 'Agarbatti Business Starter Bundle'),
  "unlock_all_categories" = 0,
  "include_marketing_social" = 0,
  "allow_csv_export" = 0
WHERE "slug" = 'starter-city-pass';

UPDATE "packages"
SET
  "bundle_label" = COALESCE("bundle_label", 'Agarbatti + D2C Growth Bundle'),
  "unlock_all_categories" = 0,
  "include_marketing_social" = 1,
  "allow_csv_export" = 1
WHERE "slug" = 'all-india-vendor-directory-pro';

UPDATE "packages"
SET
  "bundle_label" = COALESCE("bundle_label", 'Turnkey Empire (All Access)'),
  "unlock_all_categories" = 1,
  "include_marketing_social" = 1,
  "allow_csv_export" = 1
WHERE "slug" = 'turnkey-business-growth-subscription';

-- Manual rollback for 0003_package_access_tiers.sql (kept outside prisma/migrations)
ALTER TABLE "packages" DROP COLUMN "allow_csv_export";
ALTER TABLE "packages" DROP COLUMN "include_marketing_social";
ALTER TABLE "packages" DROP COLUMN "included_category_ids_json";
ALTER TABLE "packages" DROP COLUMN "unlock_all_categories";
ALTER TABLE "packages" DROP COLUMN "bundle_label";

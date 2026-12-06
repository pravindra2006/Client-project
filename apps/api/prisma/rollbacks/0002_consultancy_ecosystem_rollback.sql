-- Rollback script for 0002_consultancy_ecosystem.sql (Safe reverse order)
DROP TABLE IF EXISTS "analytics_events";
DROP TABLE IF EXISTS "business_assessments";
DROP TABLE IF EXISTS "vendor_shortlists";
DROP TABLE IF EXISTS "quotation_items";
DROP TABLE IF EXISTS "quotations";
DROP TABLE IF EXISTS "lead_status_history";
DROP TABLE IF EXISTS "lead_answers";
DROP TABLE IF EXISTS "lead_service_selections";
DROP TABLE IF EXISTS "consultancy_leads";
DROP TABLE IF EXISTS "page_revisions";
DROP TABLE IF EXISTS "consultancy_pages";
DROP TABLE IF EXISTS "vendor_category_relations";
DROP TABLE IF EXISTS "services";
DROP TABLE IF EXISTS "service_categories";
DROP TABLE IF EXISTS "organization_members";
DROP TABLE IF EXISTS "organizations";
DROP INDEX IF EXISTS "supplier_resources_verification_status_is_active_idx";

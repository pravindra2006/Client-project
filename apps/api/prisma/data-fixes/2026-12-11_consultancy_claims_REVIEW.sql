-- ============================================================================
-- DATA FIX PROPOSAL — REVIEW BEFORE RUNNING. NOT APPLIED BY ANY SCRIPT.
-- Audit finding BIZ-01 / UX-05 (11 Dec 2026).
--
-- Production advertises "12+ City", "All-India" and four named cities while the
-- directory holds 3 vendors in 1 city (2 of them duplicate rows for Devashish
-- Perfumery House). The site now shows live coverage on every plan card, but
-- the plan feature text itself lives in the database and must be corrected by
-- the owner. Run the SELECTs first, then edit the UPDATE text to match reality.
--
--   npx wrangler d1 execute devashish-db --remote --file=prisma/data-fixes/<this file>
-- ============================================================================

-- 1. Inspect what is advertised.
SELECT name, price_inr, features_json FROM packages WHERE is_active = 1 ORDER BY sort_order;

-- 2. Inspect real coverage.
SELECT city, category, COUNT(*) AS vendors
FROM supplier_resources WHERE is_active = 1
GROUP BY city, category ORDER BY city, category;

-- 3. Find duplicate vendor rows (same name + city + category).
SELECT LOWER(TRIM(supplier_name)) AS name, city, category, COUNT(*) AS copies, GROUP_CONCAT(id) AS ids
FROM supplier_resources
GROUP BY LOWER(TRIM(supplier_name)), city, category
HAVING COUNT(*) > 1;

-- 4. After choosing which duplicate to keep, deactivate the others (edit ids):
-- UPDATE supplier_resources SET is_active = 0, updated_at = CURRENT_TIMESTAMP
-- WHERE id IN ('<duplicate-id>');

-- 5. Replace unverifiable coverage wording in plan features. Suggested text
--    removes the numbers/cities and otherwise keeps your wording. Edit freely.
-- UPDATE packages SET updated_at = CURRENT_TIMESTAMP, features_json = json_array(
--   'Unlocked Phone & WhatsApp contacts for Perfume, Bamboo Stick & Premix vendors',
--   'City-filtered supplier comparison (current coverage shown on this plan)',
--   'Standard MOQ negotiation benchmarks & advance-order checklist',
--   '1x 1-on-1 sourcing review call + 90 days portal subscription'
-- ) WHERE slug = 'starter-city-pass';
--
-- UPDATE packages SET updated_at = CURRENT_TIMESTAMP, features_json = json_array(
--   'City-wise verified vendor directory (Perfumes, Sticks, Premix, Boxes, Machinery)',
--   'Direct Instagram (@handle), YouTube & Agency Contacts for Reels & D2C branding',
--   '1-Click Call, WhatsApp & CSV Vendor List Export inside Subscriber Portal',
--   '3x 1-on-1 Advisory Sessions + Live Q&A Workshops + 365 days full updates'
-- ) WHERE slug = '<pro-plan-slug>';

-- 6. Remove "All-India Coverage" from the consultancy hero (stored in settings).
SELECT value_json FROM site_settings WHERE key = 'consultancy_config';
-- UPDATE site_settings
-- SET value_json = json_set(value_json, '$.heroEyebrow', 'B2B Trade Network • Verified Supplier Directory'),
--     updated_at = CURRENT_TIMESTAMP
-- WHERE key = 'consultancy_config';

-- 7. The landing-page blocks (page builder) may also carry the hero eyebrow.
--    Edit it in Admin → Consultancy → Page Builder, then Publish; or inspect:
SELECT slug, substr(draft_blocks_json, 1, 400) AS draft_preview FROM consultancy_pages;

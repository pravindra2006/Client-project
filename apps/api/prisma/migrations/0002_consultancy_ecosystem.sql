-- Phase 1 Migration: Consultancy Ecosystem V2 (Additive & Idempotent for SQLite / Cloudflare D1)
-- Preserves all existing users, enrollments, payments, course progress, and vendor records.

-- 1. Extend supplier_resources with verification governance & display approval flags
ALTER TABLE "supplier_resources" ADD COLUMN "capacity_notes" TEXT;
ALTER TABLE "supplier_resources" ADD COLUMN "verification_status" TEXT NOT NULL DEFAULT 'verified';
ALTER TABLE "supplier_resources" ADD COLUMN "display_approved" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "supplier_resources" ADD COLUMN "verified_at" DATETIME;
ALTER TABLE "supplier_resources" ADD COLUMN "verified_by" TEXT;
CREATE INDEX IF NOT EXISTS "supplier_resources_verification_status_is_active_idx" ON "supplier_resources"("verification_status", "is_active");

-- 2. Organizations & Granular Studio Roles
CREATE TABLE IF NOT EXISTS "organizations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "city" TEXT,
    "gst_number" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "organizations_slug_key" ON "organizations"("slug");

CREATE TABLE IF NOT EXISTS "organization_members" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organization_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "studio_role" TEXT NOT NULL DEFAULT 'customer',
    "permissions_json" TEXT NOT NULL DEFAULT '[]',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "organization_members_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "organization_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "organization_members_organization_id_user_id_key" ON "organization_members"("organization_id", "user_id");
CREATE INDEX IF NOT EXISTS "organization_members_user_id_idx" ON "organization_members"("user_id");

-- 3. Normalized Service Categories, Services & Vendor Relations
CREATE TABLE IF NOT EXISTS "service_categories" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "short_tag" TEXT,
    "description" TEXT,
    "icon" TEXT NOT NULL DEFAULT 'briefcase',
    "badge" TEXT,
    "price_label" TEXT,
    "turnaround" TEXT,
    "highlights_json" TEXT NOT NULL DEFAULT '[]',
    "add_to_form_checklist" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_visible" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "service_categories_slug_key" ON "service_categories"("slug");
CREATE INDEX IF NOT EXISTS "service_categories_is_active_is_visible_sort_order_idx" ON "service_categories"("is_active", "is_visible", "sort_order");

CREATE TABLE IF NOT EXISTS "services" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "category_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "price_minor" INTEGER,
    "price_label" TEXT,
    "turnaround" TEXT,
    "deliverables_json" TEXT NOT NULL DEFAULT '[]',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_visible" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "services_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "service_categories" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "services_slug_key" ON "services"("slug");
CREATE INDEX IF NOT EXISTS "services_category_id_is_active_sort_order_idx" ON "services"("category_id", "is_active", "sort_order");

CREATE TABLE IF NOT EXISTS "vendor_category_relations" (
    "vendor_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY ("vendor_id", "category_id"),
    CONSTRAINT "vendor_category_relations_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "supplier_resources" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "vendor_category_relations_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "service_categories" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "vendor_category_relations_category_id_idx" ON "vendor_category_relations"("category_id");

-- 4. Draft / Published CMS Pages & Revisions
CREATE TABLE IF NOT EXISTS "consultancy_pages" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "draft_blocks_json" TEXT NOT NULL DEFAULT '[]',
    "draft_form_json" TEXT NOT NULL DEFAULT '{}',
    "draft_meta_json" TEXT NOT NULL DEFAULT '{}',
    "draft_version" INTEGER NOT NULL DEFAULT 1,
    "published_revision_id" TEXT,
    "updated_by" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "consultancy_pages_slug_key" ON "consultancy_pages"("slug");

CREATE TABLE IF NOT EXISTS "page_revisions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "page_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "blocks_json" TEXT NOT NULL DEFAULT '[]',
    "form_json" TEXT NOT NULL DEFAULT '{}',
    "meta_json" TEXT NOT NULL DEFAULT '{}',
    "changelog" TEXT,
    "status" TEXT NOT NULL DEFAULT 'published',
    "published_by" TEXT,
    "published_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "page_revisions_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "consultancy_pages" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "page_revisions_page_id_version_key" ON "page_revisions"("page_id", "version");
CREATE INDEX IF NOT EXISTS "page_revisions_page_id_status_version_idx" ON "page_revisions"("page_id", "status", "version" DESC);

-- 5. Dedicated Consultancy Lead CRM & Quotations
CREATE TABLE IF NOT EXISTS "consultancy_leads" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reference_code" TEXT NOT NULL,
    "user_id" TEXT,
    "name" TEXT NOT NULL,
    "company_name" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL,
    "whatsapp" TEXT,
    "email" TEXT,
    "city" TEXT,
    "business_stage" TEXT,
    "budget_range" TEXT,
    "source_track" TEXT NOT NULL DEFAULT 'quote',
    "status" TEXT NOT NULL DEFAULT 'new',
    "assigned_to" TEXT,
    "internal_notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "consultancy_leads_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "consultancy_leads_reference_code_key" ON "consultancy_leads"("reference_code");
CREATE INDEX IF NOT EXISTS "consultancy_leads_status_created_at_idx" ON "consultancy_leads"("status", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "consultancy_leads_user_id_idx" ON "consultancy_leads"("user_id");
CREATE INDEX IF NOT EXISTS "consultancy_leads_city_idx" ON "consultancy_leads"("city");

CREATE TABLE IF NOT EXISTS "lead_service_selections" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "lead_id" TEXT NOT NULL,
    "category_id" TEXT,
    "category_name" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lead_service_selections_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "consultancy_leads" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "lead_service_selections_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "service_categories" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "lead_service_selections_lead_id_idx" ON "lead_service_selections"("lead_id");
CREATE INDEX IF NOT EXISTS "lead_service_selections_category_id_idx" ON "lead_service_selections"("category_id");

CREATE TABLE IF NOT EXISTS "lead_answers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "lead_id" TEXT NOT NULL,
    "field_key" TEXT NOT NULL,
    "field_label" TEXT NOT NULL,
    "field_type" TEXT NOT NULL,
    "value_json" TEXT NOT NULL DEFAULT 'null',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lead_answers_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "consultancy_leads" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "lead_answers_lead_id_idx" ON "lead_answers"("lead_id");

CREATE TABLE IF NOT EXISTS "lead_status_history" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "lead_id" TEXT NOT NULL,
    "from_status" TEXT,
    "to_status" TEXT NOT NULL,
    "changed_by" TEXT,
    "note" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lead_status_history_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "consultancy_leads" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "lead_status_history_lead_id_created_at_idx" ON "lead_status_history"("lead_id", "created_at" DESC);

CREATE TABLE IF NOT EXISTS "quotations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "quote_number" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "total_paise" INTEGER NOT NULL DEFAULT 0,
    "valid_until" DATETIME,
    "notes" TEXT,
    "created_by" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "quotations_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "consultancy_leads" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "quotations_quote_number_key" ON "quotations"("quote_number");
CREATE INDEX IF NOT EXISTS "quotations_lead_id_created_at_idx" ON "quotations"("lead_id", "created_at" DESC);

CREATE TABLE IF NOT EXISTS "quotation_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "quotation_id" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "quantity_label" TEXT,
    "amount_paise" INTEGER NOT NULL DEFAULT 0,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "quotation_items_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "quotations" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "quotation_items_quotation_id_sort_order_idx" ON "quotation_items"("quotation_id", "sort_order");

-- 6. Customer Workspace: Shortlist, Private Notes & 5-Stage Business Navigator
CREATE TABLE IF NOT EXISTS "vendor_shortlists" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "sample_status" TEXT NOT NULL DEFAULT 'not_requested',
    "quoted_rate" TEXT,
    "private_notes" TEXT,
    "is_pinned" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "vendor_shortlists_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "vendor_shortlists_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "supplier_resources" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "vendor_shortlists_user_id_vendor_id_key" ON "vendor_shortlists"("user_id", "vendor_id");
CREATE INDEX IF NOT EXISTS "vendor_shortlists_user_id_updated_at_idx" ON "vendor_shortlists"("user_id", "updated_at" DESC);

CREATE TABLE IF NOT EXISTS "business_assessments" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT,
    "session_token" TEXT,
    "business_type" TEXT,
    "business_stage" TEXT,
    "investment_budget" TEXT,
    "operational_json" TEXT NOT NULL DEFAULT '{}',
    "selected_category_ids_json" TEXT NOT NULL DEFAULT '[]',
    "answers_json" TEXT NOT NULL DEFAULT '{}',
    "roadmap_json" TEXT NOT NULL DEFAULT '{}',
    "current_step" INTEGER NOT NULL DEFAULT 1,
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "completed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "business_assessments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "business_assessments_session_token_key" ON "business_assessments"("session_token");
CREATE INDEX IF NOT EXISTS "business_assessments_user_id_updated_at_idx" ON "business_assessments"("user_id", "updated_at" DESC);

-- 7. Conversion Analytics Events
CREATE TABLE IF NOT EXISTS "analytics_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "event_name" TEXT NOT NULL,
    "session_hash" TEXT,
    "user_id" TEXT,
    "category_slug" TEXT,
    "city" TEXT,
    "metadata_json" TEXT NOT NULL DEFAULT '{}',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "analytics_events_event_name_created_at_idx" ON "analytics_events"("event_name", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "analytics_events_category_slug_idx" ON "analytics_events"("category_slug");

> **Historical note (11 Dec 2026):** this file records early build progress and is partly out of date — e.g. it refers to Neon/PostgreSQL and RLS, but the production database is Cloudflare D1. See the root `README.md` and `KNOWN_ISSUES.md` for current state.

# Consultancy Ecosystem Redesign & Architecture Upgrade — Progress Log

## Phase 0 — Repository Audit (Completed)

### 1. Inspected Entry Points & Stack
- **Monorepo:** `pnpm` workspaces (`apps/web`, `apps/api`, `packages/shared`).
- **Frontend (`apps/web`):** React 19 + Vite 8 + Tailwind CSS v4 + React Router DOM 7 + Radix UI + Lucide Icons.
  - Vertical A (Storefront): `/`, `/about`, `/products`, `/products/:slug`, `/industries`, `/manufacturing`, `/gallery`, `/contact`, `/enquiry` — untouched.
  - Vertical B (Consultancy): `/consultancy`, `/consultancy/packages`, `/consultancy/login`, `/consultancy/register`, `/consultancy/dashboard/*`.
  - Admin Panel: `/admin/*` including `/admin/consultancy`.
- **Backend (`apps/api`):** Hono 4 on Cloudflare Workers + Cloudflare D1 (`env.DB`) + Prisma 7 (`@prisma/adapter-d1`) + Better Auth + Razorpay + Cloudflare R2 (`R2_PRIVATE` / `R2_PUBLIC`).
  - Local development runs cleanly in `LOCAL_PREVIEW_MODE=true` via `apps/api/src/lib/preview/{prisma-mock,seed-state,auth,media-store}.ts`.

### 2. Existing Database Models & Gaps
- Existing models in `apps/api/prisma/schema.prisma`: `User`, `Session`, `Account`, `Verification`, `SiteSetting`, `HomepageSection`, `NavigationItem`, `CmsPage`, `Testimonial`, `GalleryItem`, `Category`, `Product`, `Enquiry`, `Package`, `Module`, `PackageModule`, `Lesson`, `LessonResource`, `SupplierResource`, `Payment`, `WebhookEvent`, `Enrollment`, `LearningProgress`, `LiveClass`, `ConsultationBooking`, `ActivityLog`.
- **Identified Gaps:**
  1. Consultancy config (`vendorCategories`, `formConfig`, `sections`) stored solely in a single `SiteSetting` JSON blob (`consultancy_config`), with no Draft/Published revisions or rollback.
  2. `SupplierResource.category` stored only as free text with no relational `ServiceCategory` mapping (`VendorCategoryRelation`).
  3. Consultancy intake leads reused `Enquiry` (`sourcePage = "/consultancy"`) instead of a dedicated `ConsultancyLead` CRM with status history, notes, quotations, and service selections.
  4. Public `/consultancy` rendered all sections in a single long scroll rather than a guided 3-step funnel + optional 5-stage Business Navigator.
  5. Subscriber portal (`/consultancy/dashboard/*`) lacked Vendor Shortlist, private notes, sample tracking, comparison, onboarding milestones, and contextual entitlement-based upgrade prompts.
  6. Admin `/admin/consultancy` had 9 separate tabs without split-screen live preview, draft/publish/rollback, CSV vendor import, or Kanban CRM.

### 3. Dependency & Compatibility Strategy
- Preserve all existing routes (`/api/packages`, `/api/lms/*`, `/api/payments/*`, `/api/webhooks/razorpay`, `/api/student/me`, `/api/admin/consultancy`) with full backward compatibility.
- Preserve existing customer accounts, enrollments, payments, course progress, and vendor records.
- Add idempotent SQL migration `0002_consultancy_ecosystem.sql` plus idempotent category migration helper (`migrateLegacySupplierCategories`) that produces a full migration report without destroying legacy `SupplierResource.category`.

## Phase Status Tracker

- [x] **Phase 0:** Repository Audit & Implementation Plan
- [x] **Phase 1:** Database Schema, Migration (`0002_consultancy_ecosystem.sql`), Preview Store Parity, Category Migration Service
- [x] **Phase 2:** Domain Modules, Draft/Published CMS, Public 3-Step Funnel (`/consultancy`)
- [x] **Phase 3:** 4-Workspace Admin Studio (`/admin/consultancy`)
- [x] **Phase 4:** Customer Business Workspace (`/consultancy/dashboard/*`)
- [x] **Phase 5:** 5-Stage Business Navigator, Conversion Analytics, Performance Caching & Full Test Verification

## Verified Checks & Artifacts

- **Database Migration (Additive & Idempotent):** `apps/api/prisma/migrations/0002_consultancy_ecosystem.sql`
- **Manual Rollback Script (Outside D1 migrations dir):** `apps/api/prisma/rollbacks/0002_consultancy_ecosystem_rollback.sql`
- **D1 Batch Transaction Compliance:** All new multi-write D1 queries (`createConsultancyLead`, `updateLeadPipelineStage`, `createLeadQuotation`, and admin `package` upsert) use Cloudflare D1 batch transactions (`prisma.$transaction([...])`) rather than interactive callbacks.
- **Verification Commands Passed:**
  - `pnpm format:check` (Prettier clean across all workspace files)
  - `pnpm check-types` (`@devashish/shared`, `@devashish/api`, `@devashish/web` exited 0)
  - `pnpm lint` (ESLint exited 0 with 0 warnings)
  - `pnpm test` (`vitest run`: `7 passed (7)` in `tests/unit/ecosystem.test.ts`)
  - `pnpm build` (Vite build + Wrangler dry-run Worker bundle succeeded)
  - `pnpm test:e2e` (`playwright test`: `4 passed (4)` across Vertical A & B, auth fail-closed, navigation, and consultancy 3-step funnel quote submission)

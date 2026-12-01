# Devashish Perfumery House — B2B Fragrance Ecosystem & Vendor Directory Platform

A full-stack edge web application and centralized operations CMS built as a TypeScript pnpm monorepo. It powers two coordinated verticals under a single admin control plane:

1. **B2B Industrial Fragrance Storefront (`/`)** — Wholesale perfumery & attar rate-list catalogue with live Excl./Incl. GST pricing, multi-aspect studio product showcase (`1:1` square and `4:5` portrait framing), category/family filtering, quote basket workflows, and B2B bulk enquiry intake.
2. **Subscription-Gated Trade Vendor Directory & Business Consultancy (`/consultancy`)** — Tiered B2B membership plans unlocking verified city-wise raw material, packaging, machinery, and brand agency directories, direct partner contacts, downloadable guides, and 1-on-1 advisory booking.
3. **Centralized Admin & RBAC Control Panel (`/admin`)** — Full dynamic CMS governance over homepage sections, navigation menus, SEO pages, catalogue CRUD + R2 media uploads, enquiry CRM, consultancy configuration, vendor directory records, subscriber access, payment ledger, and audit logs.

---

## Tech Stack & Frameworks

| Layer                      | Technologies                                                                                                                                            |
| :------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Monorepo & Tooling**     | pnpm workspaces (`apps/web`, `apps/api`, `packages/shared`), TypeScript 5.9, ESLint 9, Prettier 3                                                       |
| **Frontend**               | React 19, Vite 8, React Router DOM 7, Tailwind CSS v4 (`@tailwindcss/vite`), Radix UI primitives, Lucide Icons, React Hook Form + `@hookform/resolvers` |
| **Backend & Edge Runtime** | Hono 4 (`@hono/zod-validator`) running on Cloudflare Workers (`wrangler` 4) with unified Static Assets binding (`ASSETS`)                               |
| **Shared Contracts**       | `@devashish/shared` workspace package — shared Zod 3 schemas, TypeScript DTOs, CSV parser/exporter, and sanitization utilities                          |
| **Database & ORM**         | Neon Serverless PostgreSQL (`@neondatabase/serverless`) + Prisma 7 (`@prisma/adapter-neon`), normalized schema with Postgres RLS policies               |
| **Authentication & RBAC**  | Better Auth 1.7 (`better-auth`) with session cookies, fail-closed API guards, and role-based access (`b2b_member` / `admin` / `super_admin`)            |
| **Media & Storage**        | Cloudflare R2 (`R2_PUBLIC` for storefront/product imagery, `R2_PRIVATE` with 60-second HMAC-SHA256 signed streaming tokens for paid resources)          |
| **Payments & Email**       | Razorpay order verification + server-side HMAC-SHA256 webhook idempotency; Resend transactional email notifications                                     |
| **Testing & QA**           | Vitest 4 (unit & Worker API integration checks), Playwright (end-to-end browser workflows)                                                              |

---

## Architecture & Engineering Approach

- **Single Edge Deployment Unit (`apps/api` + `apps/web`):**
  Cloudflare Workers (`apps/api`) serves all `/api/*`, `/robots.txt`, and `/sitemap.xml` routes worker-first while serving the compiled React SPA (`apps/web/dist`) via Cloudflare Workers Static Assets with SPA fallback.
- **Shared Contract-First Validation (`packages/shared`):**
  Request payloads, product filters, enquiry forms, CSV imports, and CMS/consultancy configuration shapes are defined once with Zod and shared across both the Hono API routes and React Hook Form validators.
- **Fail-Closed Security & Access Control:**
  - Protected `/api/admin/*`, `/api/student/*`, and `/api/lms/*` endpoints fail closed (`401` / `403`) without a verified server-side session and required role or active paid subscription.
  - Unauthenticated access to protected dashboard routes redirects cleanly at the router layer.
  - Private vendor directory contacts, social handles, and paid downloadable files stay server-side locked (`403 ENROLLMENT_REQUIRED`) until payment verification or manual admin activation.
- **Payment Integrity & Idempotency:**
  Payment fulfillment relies on server-side Razorpay signature verification paired with persisted `WebhookEvent` deduplication (`payment.captured` / refund revocation inside atomic Prisma `$transaction` blocks).
- **Zero-Crop Multi-Aspect Media Pipeline (`1:1` & `4:5`):**
  Admin uploads (`JPG`, `PNG`, `WebP`, `AVIF`) store directly into Cloudflare R2 via `/api/admin/storage/upload` without forced cropping, and storefront product cards (`aspect-square` + `object-contain`) and detail pages (`aspect-[4/5]` + `object-contain`) frame both square and portrait photography cleanly.
- **Dynamic CMS & Local Preview Parity:**
  Storefront copy, navigation menus, bank settlement cards, and consultancy directory settings are driven by JSONB `site_settings`, `homepage_sections`, and `cms_pages` tables managed from `/admin`. During offline local development without a live PostgreSQL connection, an explicit `LOCAL_PREVIEW_MODE` worker flag can be enabled in local-only ignored configuration to test CMS, product uploads, and B2B flows against an in-memory store.

---

## Project Structure

```text
devashish-ecosystem/
├── apps/
│   ├── api/                        # Cloudflare Worker (Hono API + R2 + Auth + Prisma)
│   │   ├── prisma/                 # Prisma schema, RLS SQL policies, seed script
│   │   ├── src/
│   │   │   ├── db/                 # Neon Serverless Prisma client factory
│   │   │   ├── lib/                # Guards, Better Auth config, Razorpay/R2 HMAC helpers, catalogs
│   │   │   └── routes/             # admin, cms, enquiries, lms, packages, payments, products, seo, storage, student, webhooks
│   │   └── wrangler.jsonc          # Worker entry, R2 buckets, and static asset bindings
│   └── web/                        # React 19 + Vite SPA (Storefront, Consultancy Portal, Admin Panel)
│       ├── public/images/          # Optimized WebP editorial & product media
│       └── src/
│           ├── components/         # Shared UI primitives & vertical navigation shells
│           ├── lib/                # API client, Better Auth client, Quote Basket state
│           └── pages/
│               ├── main/           # Public B2B catalog, rate list, gallery, enquiry pages
│               ├── consultancy/    # B2B partner auth, plans, vendor directory portal
│               └── admin/          # Executive KPIs, CMS manager, catalog CRUD, operations CRM
├── packages/
│   └── shared/                     # Shared TypeScript types, Zod schemas, CSV & URL helpers
├── tests/
│   ├── unit/                       # Vitest unit & Worker API route checks
│   └── e2e/                        # Playwright browser E2E specs
├── .env.example                    # Environment variable template (no real secrets)
├── package.json                    # Workspace scripts
├── playwright.config.ts
└── vitest.config.ts
```

---

## Environment Configuration

1. Copy `.env.example` to `.env` (and `.dev.vars` inside `apps/api/` for local Cloudflare Worker runs).
2. Configure required runtime variables and Cloudflare secrets (`DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET`, `R2_SIGNING_SECRET`, `RAZORPAY_*`, `RESEND_API_KEY`, `APP_URL`, `API_URL`).
3. Keep all `.env*` (except `.env.example`) and `.dev.vars` files untracked — they are ignored by `.gitignore`.

---

## Development & Verification Scripts

```bash
# Install workspace dependencies
pnpm install

# Generate Prisma client, apply migrations, and seed initial CMS & catalog data
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# Build shared package + frontend SPA + verify Worker bundle
pnpm build

# Run local Cloudflare Worker + static SPA preview server (port 8787)
pnpm dev:api

# Run quality gates
pnpm format:check
pnpm check-types
pnpm lint
pnpm test        # Vitest unit/API suite
pnpm test:e2e    # Playwright E2E suite (expects local server running on 8787)
```

---

## License

Private proprietary codebase — Devashish Perfumery House. Unauthorized distribution or reproduction is prohibited.

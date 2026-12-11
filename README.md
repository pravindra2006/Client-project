# Devashish Perfumery House — B2B Fragrance Ecosystem & Vendor Directory Platform

A full-stack edge web application and centralized operations CMS built as a TypeScript pnpm monorepo. It powers two coordinated verticals under a single admin control plane:

1. **B2B Industrial Fragrance Storefront (`/`)** — Wholesale perfumery & attar rate-list catalogue with live Excl./Incl. GST pricing, multi-aspect studio product showcase (`1:1` square and `4:5` portrait framing), category/family filtering, quote basket workflows, and B2B bulk enquiry intake.
2. **Subscription-Gated Trade Vendor Directory & Business Consultancy (`/consultancy`)** — Tiered B2B membership plans unlocking verified city-wise raw material, packaging, machinery, and brand agency directories, direct partner contacts, downloadable guides, and 1-on-1 advisory booking.
3. **Centralized Management Control Panel (`/admin`)** — Visual non-developer CMS for homepage sections (section-specific editors, button destination dropdowns, metrics & stage builders), navigation menus, SEO info pages, gallery & review management, catalogue CRUD + image uploads, enquiry CRM, consultancy plans & city vendors, member access, payments & refunds, and team account permissions.

---

## Tech Stack & Frameworks

| Layer                      | Technologies                                                                                                                                            |
| :------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Monorepo & Tooling**     | pnpm workspaces (`apps/web`, `apps/api`, `packages/shared`), TypeScript 5.9, ESLint 9, Prettier 3                                                       |
| **Frontend**               | React 19, Vite 8, React Router DOM 7, Tailwind CSS v4 (`@tailwindcss/vite`), Radix UI primitives, Lucide Icons, React Hook Form + `@hookform/resolvers` |
| **Backend & Edge Runtime** | Hono 4 running on Cloudflare Workers (`wrangler` 4) with unified Static Assets binding (`ASSETS`)                                                       |
| **Shared Contracts**       | `@devashish/shared` workspace package — shared Zod 3 schemas, TypeScript DTOs, CSV parser/exporter, and sanitization utilities                          |
| **Database & ORM**         | Cloudflare D1 Serverless SQLite (`env.DB`) + Prisma 7 (`@prisma/adapter-d1`) with versioned D1 SQL migrations and idempotent seeding                    |
| **Authentication & RBAC**  | Better Auth 1.7 (`better-auth`) with session cookies, fail-closed API guards, and role-based access (`b2b_member` / `admin` / `super_admin`)            |
| **Media & Storage**        | Cloudflare R2 (`R2_PUBLIC` / `R2_PRIVATE`, 60-second signed download tokens) — **coded but not yet bound in production**; see `wrangler.jsonc`          |
| **Payments & Email**       | Razorpay order verification + HMAC webhook; idempotent, crash-safe activation; email via Gmail relay, Brevo or Resend                                   |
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
  Payment fulfillment relies on server-side Razorpay signature verification and persisted `WebhookEvent` deduplication. Note that **Prisma `$transaction` is not atomic on D1** (the adapter runs statements one by one), so activation (`routes/payments/activate-enrollment.ts`) is an ordered, idempotent state machine backed by a unique index (migration 0005) and a daily reconciliation in the cron trigger.
- **Edge Hardening:**
  Security headers + CSP on every response, request body limits, Workers Rate Limiting bindings on forms/auth, optional Cloudflare Turnstile, router-level admin guard, fail-closed `BETTER_AUTH_SECRET`, and super-admin-only changes (with email alert) to bank/UPI details.
- **SEO:**
  The Worker (and `apps/web/functions/_middleware.ts` on Pages) injects per-URL title, description, canonical, Open Graph and JSON-LD into the SPA shell, returns real 404s, and 301-redirects old WordPress URLs (`packages/shared/src/utils/legacy-redirects.ts`).
- **Zero-Crop Multi-Aspect Media Pipeline (`1:1` & `4:5`):**
  Admin uploads (`JPG`, `PNG`, `WebP`, `AVIF`) store directly into Cloudflare R2 via `/api/admin/storage/upload` without forced cropping, and storefront product cards (`aspect-square` + `object-contain`) and detail pages (`aspect-[4/5]` + `object-contain`) frame both square and portrait photography cleanly.
- **Design System & Modular Architecture:**
  - `packages/shared` splits DTO types, Zod validators, and utilities cleanly by domain (`common`, `cms`, `catalog`, `consultancy`, `operations`, `admin`).
  - Both backend (`apps/api/src/routes/<domain>/<method>/`) and frontend (`apps/web/src/api/<domain>/<method>/`) mirror the same domain + HTTP-method folder structure (`get`, `post`, `put`, `patch`, `delete`).
  - Frontend primitives (`apps/web/src/components/ui/{primitives,layout}/`) and CSS design tokens (`apps/web/src/index.css`) enforce reusable accessibility and styling across all portals, with technical errors logged server-side and sanitized before reaching end users.
- **Visual CMS & Vendor Directory Workflow:**
  Storefront copy, navigation menus, bank settlement cards, and consultancy settings use guided visual editors, upload-first media pickers, and route/category dropdowns (no raw JSON editing required). Adding a city vendor requires Name, Phone Number, Supply Category, City, and State, while Website and social handles remain optional. During offline local development without a D1 binding, `LOCAL_PREVIEW_MODE` in local `.dev.vars` enables testing against an in-memory store.

---

## Project Structure

```text
devashish-ecosystem/
├── apps/
│   ├── api/                        # Cloudflare Worker (Hono API + D1 + Auth + Prisma)
│   │   ├── prisma/                 # Prisma SQLite/D1 schema, SQL migrations, D1 seed generator
│   │   ├── src/
│   │   │   ├── data/               # Master 107-SKU wholesale rate list dataset
│   │   │   ├── db/                 # Cloudflare D1 Prisma client factory (`@prisma/adapter-d1`)
│   │   │   ├── lib/
│   │   │   │   ├── auth/           # Better Auth setup, fail-closed API/role/enrollment guards
│   │   │   │   ├── catalog/        # Catalog builders, vendor directory & preview defaults
│   │   │   │   ├── http/           # Request context, response envelope, email & audit logs
│   │   │   │   ├── preview/        # In-memory Prisma mock, preview auth & media store
│   │   │   │   └── security/       # Crypto HMAC helpers, rate limiting, Razorpay & R2 tokens
│   │   │   ├── routes/             # Domain/HTTP-method route modules (<domain>/<method>/<endpoint>.ts)
│   │   │   └── types/              # API-internal auth, payment, storage & preview types
│   │   └── wrangler.jsonc          # Worker entry, R2 buckets, and static asset bindings
│   └── web/                        # React 19 + Vite SPA (Storefront, Consultancy Portal, Admin Panel)
│       ├── public/images/          # Optimized WebP editorial & product media
│       └── src/
│           ├── api/                # Typed frontend API clients (<domain>/<method>/<endpoint>.ts)
│           ├── components/
│           │   ├── ui/             # Radix UI primitives (`primitives/`, `layout/`)
│           │   ├── main/           # B2B storefront layout, quote drawer & product cards
│           │   └── consultancy/    # Consultancy layout & membership plan cards
│           ├── lib/                # Modular utilities (`api/`, `auth/`, `state/`, `utils/`)
│           └── pages/
│               ├── main/           # `home/`, `products/`, `info/` storefront pages
│               ├── consultancy/    # `auth/`, `public/`, lazy-loaded `dashboard/`
│               └── admin/          # `auth/`, `layout/`, `overview/`, `cms/`, `products/`, `enquiries/`, `consultancy/`, `students/`, `payments/`, `users/`
├── packages/
│   └── shared/src/                 # Domain-split `types/`, `validators/`, and `utils/`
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
2. Configure runtime variables and Cloudflare secrets as listed in `.env.example`. `BETTER_AUTH_SECRET` (32+ chars) is **required** outside localhost — the API refuses to run without it. The database is the D1 binding `DB` in `apps/api/wrangler.jsonc` (no connection string).
3. Keep all `.env*` (except `.env.example`) and `.dev.vars` files untracked — they are ignored by `.gitignore`.

### Google Sign-In (free, unlimited users)

Google sign-in runs entirely on Better Auth + Cloudflare D1 — no third-party auth vendor and no per-user billing.

1. Create an OAuth client at [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials) (type: **Web application**) and add these authorized redirect URIs:
   - `http://localhost:5173/api/auth/callback/google`
   - `http://localhost:8787/api/auth/callback/google`
   - `https://<your-worker-domain>/api/auth/callback/google`
2. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` locally in `apps/api/.dev.vars`, and in production with `wrangler secret put GOOGLE_CLIENT_ID` / `wrangler secret put GOOGLE_CLIENT_SECRET`.
3. The "Sign in with Google" button is rendered automatically on `/login`, `/register`, `/consultancy/login`, and `/consultancy/register` as soon as `GET /api/health` reports `googleAuthEnabled: true`.
4. Google sign-ups get `role = student` (roles are never client-writable) and verified emails are linked to existing password accounts automatically.

---

## Development & Verification Scripts

```bash
# Install workspace dependencies
pnpm install

# Generate Prisma client, apply D1 migrations, and generate + apply D1 seed SQL
pnpm db:generate
pnpm --filter @devashish/api exec wrangler d1 migrations apply devashish-db --local -y
pnpm db:seed
pnpm --filter @devashish/api exec wrangler d1 execute devashish-db --local --file=prisma/seed-d1.sql -y

# Build shared package + frontend SPA + verify Worker bundle
pnpm build

# Deploy to Cloudflare Workers + D1 — read docs/DEPLOYMENT_RUNBOOK.md first
pnpm deploy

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

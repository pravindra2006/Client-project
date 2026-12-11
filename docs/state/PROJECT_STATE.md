> **Historical note (11 Dec 2026):** this file records early build progress and is partly out of date — e.g. it refers to Neon/PostgreSQL and RLS, but the production database is Cloudflare D1. See the root `README.md` and `KNOWN_ISSUES.md` for current state.

# Project State — Devashish Perfumery House Ecosystem

**Last Updated:** 2026-11-26 20:45 IST  
**Active Architecture:** Cloudflare Pages (`apps/web`) + Cloudflare Workers & Hono (`apps/api`) + Neon PostgreSQL + Prisma 7 (`runtime = "cloudflare"`) + Better Auth + Cloudflare R2 (`R2_PRIVATE` / `R2_PUBLIC`)  
**Master Guide Addendum:** [ARCHITECTURE_MIGRATION_ADDENDUM.md](./ARCHITECTURE_MIGRATION_ADDENDUM.md)

## Local Development Servers (Currently Live)
- **Frontend SPA (Vite / Cloudflare Pages target):** `http://localhost:5173`
- **Backend Worker API (Wrangler / Hono / R2 local):** `http://localhost:8787` (`http://localhost:8787/api/health`)

## Verified Build & Quality Status
- `pnpm format:check` — **PASSED**
- `pnpm check-types` (`@devashish/shared`, `@devashish/api`, `@devashish/web`) — **PASSED** (`tsc --noEmit`)
- `pnpm lint` (`eslint .`) — **PASSED** (0 errors, 0 warnings)
- `pnpm test` (`vitest run`) — **PASSED** (6/6 unit tests)
- `pnpm build` (`vite build` + `wrangler deploy --dry-run`) — **PASSED**
- `pnpm test:e2e` (`playwright test` against live `5173` + `8787`) — **PASSED** (2/2 tests)

## Environment Status & External Credentials Required
- Database schema (`apps/api/prisma/schema.prisma`), Neon seed script (`apps/api/prisma/seed.ts`), and RLS SQL (`apps/api/prisma/rls_policies.sql`) are ready, with **Better Auth + all 22 domain tables**.
- Live Neon migration (`db:migrate` / `db:seed`) and live Cloudflare deploy (`wrangler pages deploy` / `wrangler deploy`) are **blocked only on user credentials**:
  1. Neon `DATABASE_URL` & `DIRECT_URL`
  2. `BETTER_AUTH_SECRET`, `R2_SIGNING_SECRET`
  3. Razorpay `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
  4. Cloudflare `wrangler login` (or `CLOUDFLARE_API_TOKEN`)

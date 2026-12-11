> **Historical note (11 Dec 2026):** this file records early build progress and is partly out of date — e.g. it refers to Neon/PostgreSQL and RLS, but the production database is Cloudflare D1. See the root `README.md` and `KNOWN_ISSUES.md` for current state.

# Changelog

## [2.0.0] — 2026-11-26 (Cloudflare Stack Migration)
- **Architecture Pivot:** Migrated from Next.js 15 + Supabase + `@opennextjs/cloudflare` to `pnpm` monorepo with React 19 SPA (`apps/web`, Cloudflare Pages), Hono API (`apps/api`, Cloudflare Workers), Neon PostgreSQL + Prisma 7 (`runtime = "cloudflare"`), Better Auth, and Cloudflare R2 private/public buckets.
- **Prisma Workers Fix:** Configured `runtime = "cloudflare"` in `apps/api/prisma/schema.prisma` so `@prisma/client/runtime/wasm-compiler-edge` runs inside `workerd` without Node `fileURLToPath(import.meta.url)`.
- **Security:** Added `apps/api/prisma/rls_policies.sql` matching all 22 domain tables + Better Auth tables alongside Hono RBAC/enrollment guards and 60s R2 signed stream tokens.
- **Verification:** Verified `prettier --check`, `tsc --noEmit`, `eslint .`, `vitest run` (6/6), `vite build`, `wrangler deploy --dry-run`, live local servers (`:5173` & `:8787`), and `playwright test` (2/2).

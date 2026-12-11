> **Historical note (11 Dec 2026):** this file records early build progress and is partly out of date — e.g. it refers to Neon/PostgreSQL and RLS, but the production database is Cloudflare D1. See the root `README.md` and `KNOWN_ISSUES.md` for current state.

# Architecture Migration Addendum — Cloudflare Stack (v2.0)

**Date:** 2026-11-26  
**Status:** Active & Implemented across Monorepo  
**Trigger:** User instruction to standardize hosting on **Cloudflare Pages** (frontend), **Cloudflare Workers** (backend), **Neon PostgreSQL**, and **Prisma ORM**.

## Target Stack Mapping

| Layer | Previous Blueprint (v1.0) | Migrated Production Stack (v2.0) |
| --- | --- | --- |
| **Monorepo Structure** | Single Next.js App Router repo | `pnpm` workspace monorepo: `packages/shared`, `apps/api`, `apps/web` |
| **Vertical A, B & Admin UI** | Next.js 15 App Router SSR | **React 19 + Vite + React Router v7 + Tailwind CSS v4** deployed cleanly to **Cloudflare Pages** (`apps/web/public/_redirects` for SPA routing) |
| **Backend API** | Next.js Route Handlers + OpenNext | **Cloudflare Workers + Hono** (`apps/api`, edge TypeScript API) |
| **Database & ORM** | Supabase PostgreSQL + SQL migrations | **Neon Serverless PostgreSQL** + **Prisma 7** (`generator client { runtime = "cloudflare" }`, `@prisma/adapter-neon`, `@neondatabase/serverless`) |
| **Authentication & RBAC** | Supabase Auth (`@supabase/ssr`) | **Better Auth** (`better-auth` + `prismaAdapter`) with `student` / `admin` / `super_admin` roles & `status` enforcement |
| **Private File Storage** | Supabase Private Storage (`60s` signed URLs) | **Cloudflare R2** (`R2_PRIVATE` + `R2_PUBLIC`) with **Worker HMAC-SHA256 60-second signed stream tokens** (`GET /api/storage/stream`) |
| **Payments** | Razorpay + Next.js webhooks | Razorpay Orders API + Web Crypto HMAC-SHA256 signature verification (`apps/api/src/lib/razorpay.ts`) + idempotent `/api/webhooks/razorpay` |
| **Defense-in-Depth LMS Lock** | Next.js Middleware + API + RLS + Storage | (1) React Router protected layout guards, (2) Hono API auth/RBAC/enrollment middleware, (3) Neon PostgreSQL RLS SQL ([rls_policies.sql](../../apps/api/prisma/rls_policies.sql)), (4) Private `R2_PRIVATE` bucket 60s Worker-signed tokens |

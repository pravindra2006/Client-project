# Pending Tasks (External Credentials / Cloud Provisioning)

These deployment actions depend on external accounts/secrets from the project owner:

1. **Populate Environment Secrets** (copy `.env.example` to `.dev.vars` in `apps/api/` and configure Cloudflare Dashboard secrets):
   - `DATABASE_URL` and `DIRECT_URL` (Neon PostgreSQL)
   - `BETTER_AUTH_SECRET`, `R2_SIGNING_SECRET`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
   - `RESEND_API_KEY`, `ADMIN_ALERT_EMAIL`, `EMAIL_FROM`
2. **Apply Database Schema, Seed Data, and RLS SQL on Neon:**
   - `pnpm --filter @devashish/api db:migrate` (or `npx prisma db push`)
   - `pnpm --filter @devashish/api db:seed`
   - `psql "$DIRECT_URL" -f apps/api/prisma/rls_policies.sql`
3. **Provision Cloudflare Resources & Deploy Live:**
   - Run `npx wrangler login`
   - Create R2 buckets: `npx wrangler r2 bucket create devashish-consultancy-private` and `npx wrangler r2 bucket create devashish-public-media`
   - Deploy Worker API (`apps/api`): `pnpm --filter @devashish/api deploy`
   - Deploy Frontend SPA (`apps/web`): `pnpm --filter @devashish/web build && npx wrangler pages deploy apps/web/dist --project-name devashish-web`
   - Point Razorpay webhook dashboard to `https://<your-worker-domain>/api/webhooks/razorpay`

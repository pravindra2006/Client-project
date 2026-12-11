# Deployment & Domain Cutover Runbook

Production today (11 Dec 2026):

| Host                                      | Serves                                                             |
| ----------------------------------------- | ------------------------------------------------------------------ |
| `devashishperfumeryhouse.com`             | **WordPress on Hostinger** (old site)                              |
| `devashish-web.pages.dev`                 | This app via Cloudflare Pages (+ `functions/` proxy to the Worker) |
| `devashish-api.devashish-api.workers.dev` | This app's Worker (API + the same SPA)                             |

Target: one Worker with static assets on the custom domain. Pages and `workers.dev`
then only redirect.

---

## 1. One-time setup before the next deploy

Run these in `apps/api`.

1. **Secrets.** `BETTER_AUTH_SECRET` is now mandatory outside localhost, and the API returns 500 without it.
   ```bash
   npx wrangler secret list                    # confirm BETTER_AUTH_SECRET exists
   npx wrangler secret put BETTER_AUTH_SECRET  # only if missing: openssl rand -hex 32
   npx wrangler secret put PROXY_SHARED_SECRET # same value as on the Pages project (step 3)
   npx wrangler secret put SECURITY_ALERT_EMAIL   # optional, receives bank-detail change alerts
   ```
2. **Database migration 0005** (unique index enrollment → payment). Check for duplicates first:
   ```bash
   npx wrangler d1 execute devashish-db --remote --command \
     "SELECT payment_id, COUNT(*) c FROM enrollments WHERE payment_id IS NOT NULL GROUP BY payment_id HAVING c > 1"
   npx wrangler d1 migrations apply devashish-db --remote
   ```
3. **Pages project env var.** Set `PROXY_SHARED_SECRET` (same value as the Worker) in the
   dashboard: Pages → devashish-web → Settings → Variables.
4. **Rate limiting.** `wrangler.jsonc` declares `ratelimits` bindings (Workers Rate Limiting
   API). If the deploy rejects them on your plan, delete that block; the code then falls back
   to best-effort in-memory limits.
5. **Optional: Turnstile.** Create a widget in the dashboard, then set
   `VITE_TURNSTILE_SITE_KEY` (build env) and `TURNSTILE_SECRET_KEY` (Worker secret).
6. **Optional: R2 file storage.** See the commented `r2_buckets` block in `wrangler.jsonc`.
7. **Review `apps/api/prisma/data-fixes/2026-12-11_consultancy_claims_REVIEW.sql`.** The plan
   texts in production still advertise coverage the directory does not have.

## 2. Routine deploy

```bash
pnpm install --frozen-lockfile
pnpm format:check && pnpm lint && pnpm check-types && pnpm test
npx wrangler d1 migrations apply devashish-db --remote   # from apps/api, if new migrations exist
pnpm deploy
```

CI (`.github/workflows/ci.yml`) runs the same checks on every push and pull request.

## 3. Domain cutover (WordPress → this app)

1. Export the WordPress URLs that receive traffic from Google Search Console
   (Pages → Indexed). Compare them with `packages/shared/src/utils/legacy-redirects.ts`
   (generated from `wp-sitemap.xml`) and add any missing URLs.
2. Back up WordPress (Hostinger backup + database export). Keep it reachable on a
   subdomain for 30 days in case content is needed.
3. Add the domain to Cloudflare (if not already) and lower the DNS TTL a day ahead.
4. Attach the custom domain to the Worker: Workers → devashish-api → Settings → Domains &
   Routes → add `devashishperfumeryhouse.com` and `www.devashishperfumeryhouse.com`.
5. Update the Worker variables: `APP_URL`, `API_URL` and `BETTER_AUTH_URL` =
   `https://devashishperfumeryhouse.com`.
6. Update external configuration:
   - Google OAuth client: add `https://devashishperfumeryhouse.com/api/auth/callback/google`.
   - Razorpay webhook URL: `https://devashishperfumeryhouse.com/api/webhooks/razorpay`.
   - Email sender domain (SPF/DKIM) if you send from the domain.
7. Verify:
   ```bash
   curl -sI https://devashishperfumeryhouse.com/product/dev-sandal-perfume/  # 301 → /products/dev-sandal
   curl -s  https://devashishperfumeryhouse.com/sitemap.xml | head            # URLs use the domain
   curl -sI https://devashishperfumeryhouse.com/no-such-page                  # 404
   ```
8. In Search Console, submit the new sitemap and watch Coverage for 404s over 2–4 weeks.
9. After it is stable, retire the Pages project. The Worker already redirects every
   `workers.dev` page to `APP_URL`.

## 4. Rollback

- **Worker:** `npx wrangler deployments list`, then `npx wrangler rollback <version-id>`.
- **Pages:** dashboard → Deployments → pick the previous one → _Rollback to this deployment_.
- **Database:** `prisma/rollbacks/000N_*_rollback.sql`, or point-in-time restore:
  `npx wrangler d1 time-travel restore devashish-db --timestamp=<ISO time>`.
- **Domain:** point DNS back to Hostinger. WordPress is untouched until you remove it.

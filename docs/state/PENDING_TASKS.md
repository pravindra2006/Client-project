# Pending Tasks (updated 11 Dec 2026)

See `docs/DEPLOYMENT_RUNBOOK.md` for exact commands.

1. Confirm `BETTER_AUTH_SECRET` is set in production (`wrangler secret list`).
2. Set `PROXY_SHARED_SECRET` on both the Worker and the Pages project.
3. Check for duplicate enrollment payment ids, then apply migration `0005_payment_integrity.sql` remotely.
4. Review and apply the consultancy claims data fix (`apps/api/prisma/data-fixes/`).
5. Confirm or hide testimonials; supply real photography.
6. Optional: Turnstile keys, `SECURITY_ALERT_EMAIL`, R2 buckets.
7. Plan the WordPress → app domain cutover (runbook §3).

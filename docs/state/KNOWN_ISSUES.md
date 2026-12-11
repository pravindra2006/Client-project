# Known Issues (updated 11 Dec 2026, after the audit remediation)

Fixed items from the 11 Dec 2026 audit are not repeated here; see git history on
branch `fix/audit-remediation`. Still open:

## Needs owner action / information
| ID | Issue | What is needed |
| --- | --- | --- |
| BIZ-01 | Plan feature text in production still advertises "12+ City" / named-city coverage; the directory has 3 vendors in 1 city (2 duplicates). Plan cards now show live coverage. | Review and run `apps/api/prisma/data-fixes/2026-12-11_consultancy_claims_REVIEW.sql`, or pause plan sales until the directory is populated. |
| CONTENT-01 | Three 5-star testimonials and some claims could not be verified. | Confirm each testimonial (with permission) or hide it in Admin → CMS → Testimonials. |
| UX-02 | 107 products share 5 generic images; gallery items have no images. | Real photos of the plants, lab, packaging and dispatch. |
| DEP-01 | Domain still serves WordPress. | Follow `docs/DEPLOYMENT_RUNBOOK.md` §3. |
| DEP-02 | R2 buckets not bound, so admin uploads and paid downloads are unavailable. | Enable R2 and uncomment `r2_buckets` in `wrangler.jsonc`, or keep file features out of plan descriptions. |
| SEC-01 | Production `BETTER_AUTH_SECRET` presence unverified. | `npx wrangler secret list` before deploying this branch (the API now fails closed). |
| SEO-07/08 | Templated product descriptions; no per-industry landing pages. | Factual product and industry content from the business. |

## Deliberately deferred engineering work
| ID | Item | Why deferred |
| --- | --- | --- |
| ARCH-01 | Retire the Pages project / proxy and serve only from the Worker. | Pages is the current public URL; do it at domain cutover. The Worker is already ready (handles every page, headers, SEO, redirects). |
| ARCH-02 | Remove the in-memory "preview mode" Prisma mock. | The unit tests use it as their database. Replace it with real local D1 tests (Miniflare / `getPlatformProxy`) first, then delete it. |
| ARCH-03 | Two consultancy models (v1 LMS + v2 studio). | Needs a production data check of which tables are actually used before retiring one. |
| CODE-01/05 | Split 1,000+ line components; consolidate route-per-file folders. | Large refactors with little test coverage; do them incrementally when those areas change. |
| CODE-04 | Money stored as Float (`price_inr`, `discount_value`). | Needs a data migration to integer paise; values are currently rounded correctly at use. |
| CODE-07 | Consultancy request stores a placeholder email when none is given. | Requires making `enquiries.email` nullable (migration). |
| OPS-01 | No Sentry/error-tracking SaaS. | Workers Logs (`observability`) is now enabled; add Sentry if you want alerting (needs an account/DSN). |
| PERF | Public pages are still client-rendered (head tags are injected server-side). | Full prerender/SSR is a larger migration (e.g. React Router framework mode); revisit after launch. |

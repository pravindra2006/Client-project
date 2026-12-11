/**
 * Content-Security-Policy for the HTML application. Keep in sync with
 * apps/web/public/_headers (applied by Pages / Workers static assets to files
 * served without running the Worker).
 *
 * Third parties allowed: Razorpay Checkout (script, iframe, API), Cloudflare
 * Turnstile (script, iframe). Images may come from any HTTPS origin because
 * admins can reference external image links in the CMS.
 */
export const SITE_CSP = [
  "default-src 'self'",
  "script-src 'self' https://checkout.razorpay.com https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://*.razorpay.com https://challenges.cloudflare.com",
  "frame-src https://*.razorpay.com https://challenges.cloudflare.com",
  "form-action 'self' https://*.razorpay.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

/** Strict policy for JSON / XML / text responses from the API. */
export const API_CSP = "default-src 'none'; frame-ancestors 'none'";

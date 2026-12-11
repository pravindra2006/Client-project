import type { MiddlewareHandler } from "hono";
import type { WorkerBindings } from "../../env";
import { jsonError } from "../http/response";
import { getClientIp } from "./client-ip";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Requires a valid Cloudflare Turnstile token (header `X-Turnstile-Token`) on
 * public form submissions, but only once `TURNSTILE_SECRET_KEY` is configured.
 * Until then forms keep working and rely on rate limiting + honeypot fields.
 */
export function requireTurnstile(): MiddlewareHandler<{
  Bindings: WorkerBindings;
}> {
  return async (c, next) => {
    const secret = c.env.TURNSTILE_SECRET_KEY;
    if (!secret || c.req.method !== "POST") return next();

    const token = c.req.header("x-turnstile-token") ?? "";
    if (!token) {
      return jsonError(
        c,
        "VERIFICATION_REQUIRED",
        "Please complete the verification check and submit again.",
        400,
      );
    }
    const form = new FormData();
    form.append("secret", secret);
    form.append("response", token);
    const ip = getClientIp(c);
    if (ip !== "unknown") form.append("remoteip", ip);

    try {
      const res = await fetch(VERIFY_URL, { method: "POST", body: form });
      const outcome = (await res.json()) as { success?: boolean };
      if (!outcome.success) {
        return jsonError(
          c,
          "VERIFICATION_FAILED",
          "Verification failed. Please refresh the page and try again.",
          400,
        );
      }
    } catch (err) {
      console.error("[Turnstile] verification request failed", err);
      return jsonError(
        c,
        "VERIFICATION_UNAVAILABLE",
        "Verification is temporarily unavailable. Please try again shortly.",
        503,
      );
    }
    return next();
  };
}

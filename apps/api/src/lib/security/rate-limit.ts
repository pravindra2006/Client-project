import type { Context, MiddlewareHandler } from "hono";
import type { WorkerBindings } from "../../env";
import { jsonError } from "../http/response";
import { getClientIp } from "./client-ip";

/**
 * Rate limiting backed by the Cloudflare Workers Rate Limiting API
 * (`ratelimits` bindings in wrangler.jsonc). Counters are shared across all
 * isolates in a Cloudflare location, unlike an in-memory Map, which is reset
 * per isolate and therefore provides no real protection on Workers.
 *
 * When a binding is absent (local dev, unit tests) an in-memory fallback is
 * used so behaviour stays testable.
 */
export type RateLimitBindingName = "RL_FORMS" | "RL_AUTH" | "RL_EVENTS";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const FALLBACK_LIMITS: Record<RateLimitBindingName, number> = {
  RL_FORMS: 5,
  RL_AUTH: 10,
  RL_EVENTS: 30,
};
const FALLBACK_WINDOW_MS = 60 * 1000;
const buckets = new Map<string, RateLimitBucket>();

function fallbackAllow(binding: RateLimitBindingName, key: string): boolean {
  const now = Date.now();
  const bucketKey = `${binding}:${key}`;
  const existing = buckets.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + FALLBACK_WINDOW_MS });
    return true;
  }
  if (existing.count >= FALLBACK_LIMITS[binding]) return false;
  existing.count += 1;
  return true;
}

export async function isRateLimited(
  env: WorkerBindings,
  binding: RateLimitBindingName,
  key: string,
): Promise<boolean> {
  const limiter = env[binding];
  if (limiter) {
    try {
      const { success } = await limiter.limit({ key });
      return !success;
    } catch (err) {
      // Never take the site down because the limiter is unavailable.
      console.error("[RateLimit] limiter error", { binding, err });
      return false;
    }
  }
  return !fallbackAllow(binding, key);
}

/** Hono middleware: limits a route per client IP using the given binding. */
export function rateLimit(
  binding: RateLimitBindingName,
  scope: string,
): MiddlewareHandler<{ Bindings: WorkerBindings }> {
  return async (c, next) => {
    if (c.req.method === "GET" || c.req.method === "OPTIONS") return next();
    const key = `${scope}:${getClientIp(c as Context<{ Bindings: WorkerBindings }>)}`;
    if (await isRateLimited(c.env, binding, key)) {
      c.header("Retry-After", "60");
      return jsonError(
        c,
        "RATE_LIMITED",
        "Too many requests. Please wait a minute and try again.",
        429,
      );
    }
    return next();
  };
}

export function resetRateLimitBuckets() {
  buckets.clear();
}

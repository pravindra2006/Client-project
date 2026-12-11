import type { Context } from "hono";
import type { WorkerBindings } from "../../env";
import { constantTimeEqual } from "./crypto";

/**
 * Resolves the real client IP.
 *
 * Requests that arrive through the Cloudflare Pages proxy (apps/web/functions)
 * reach this Worker as a subrequest, so `cf-connecting-ip` is Cloudflare's
 * egress address shared by every visitor. The proxy therefore forwards the
 * visitor's IP in `x-dph-client-ip`, which is trusted only when the request
 * also carries the shared `PROXY_SHARED_SECRET`. Client-supplied
 * `x-forwarded-for` is never trusted, so it cannot be used to dodge limits.
 */
export function getClientIp(c: Context<{ Bindings: WorkerBindings }>): string {
  const secret = c.env?.PROXY_SHARED_SECRET;
  const forwarded = c.req.header("x-dph-client-ip");
  if (secret && forwarded) {
    const presented = c.req.header("x-dph-proxy-secret") ?? "";
    if (constantTimeEqual(presented, secret)) return forwarded;
  }
  return c.req.header("cf-connecting-ip") || "unknown";
}

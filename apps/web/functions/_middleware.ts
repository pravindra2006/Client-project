import {
  injectPageMeta,
  legacyRedirectFor,
  loginRedirectFor,
  type PageMeta,
} from "@devashish/shared";
import type { PagesProxyEnv } from "./_shared/proxy";

interface MiddlewareContext {
  request: Request;
  env: PagesProxyEnv;
  next: () => Promise<Response>;
}

const DEFAULT_API_ORIGIN = "https://devashish-api.devashish-api.workers.dev";

/**
 * For HTML page requests, asks the API Worker for this URL's metadata and
 * injects it into the SPA shell (title, description, canonical, Open Graph,
 * JSON-LD, correct 404 status). Static files and /api requests pass through.
 * If the metadata lookup fails, the page is served unchanged.
 */
export async function onRequest(context: MiddlewareContext): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const isPageRequest =
    request.method === "GET" &&
    !url.pathname.startsWith("/api/") &&
    !/\.[a-z0-9]{2,5}$/i.test(url.pathname);

  if (isPageRequest) {
    const legacy = legacyRedirectFor(url.pathname);
    if (legacy) return Response.redirect(new URL(legacy, url).toString(), 301);
    const target = loginRedirectFor(
      url.pathname,
      request.headers.get("cookie"),
    );
    if (target) return Response.redirect(new URL(target, url).toString(), 302);
  }

  const response = await context.next();
  if (
    !isPageRequest ||
    !(response.headers.get("Content-Type") ?? "").includes("text/html")
  ) {
    return response;
  }

  try {
    const origin = (env.API_ORIGIN || DEFAULT_API_ORIGIN).replace(/\/$/, "");
    const metaRes = await fetch(
      `${origin}/api/seo/meta?path=${encodeURIComponent(url.pathname)}`,
      { cf: { cacheTtl: 60, cacheEverything: true } } as RequestInit,
    );
    if (!metaRes.ok) return response;
    const body = (await metaRes.json()) as {
      success: boolean;
      data?: PageMeta;
    };
    if (!body.success || !body.data) return response;
    return injectPageMeta(response, body.data);
  } catch {
    return response;
  }
}

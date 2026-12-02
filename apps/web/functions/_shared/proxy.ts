export interface PagesProxyEnv {
  API_ORIGIN?: string;
}

export interface PagesProxyContext {
  request: Request;
  env: PagesProxyEnv;
}

const DEFAULT_API_ORIGIN = "https://devashish-api.devashish-api.workers.dev";

/**
 * Proxies same-origin Pages requests (`/api/*`, `/robots.txt`, `/sitemap.xml`)
 * to the backend Cloudflare Worker while preserving cookies, redirects, and
 * client IP headers so Better Auth sessions and Google OAuth stay first-party.
 */
export async function proxyToWorker(
  context: PagesProxyContext,
): Promise<Response> {
  const { request, env } = context;
  const upstreamBase = (env.API_ORIGIN || DEFAULT_API_ORIGIN).replace(
    /\/$/,
    "",
  );
  const incomingUrl = new URL(request.url);
  const targetUrl = `${upstreamBase}${incomingUrl.pathname}${incomingUrl.search}`;

  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("content-length");

  const clientIp = request.headers.get("cf-connecting-ip");
  if (clientIp && !headers.has("x-forwarded-for")) {
    headers.set("x-forwarded-for", clientIp);
  }
  headers.set("x-forwarded-host", incomingUrl.host);
  headers.set("x-forwarded-proto", incomingUrl.protocol.replace(":", ""));

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const upstreamResponse = await fetch(targetUrl, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    redirect: "manual",
  });

  const responseHeaders = new Headers(upstreamResponse.headers);
  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  });
}

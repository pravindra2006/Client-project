export interface PagesProxyEnv {
  API_ORIGIN?: string;
  /** Must match the Worker's PROXY_SHARED_SECRET so it trusts x-dph-client-ip. */
  PROXY_SHARED_SECRET?: string;
}

export interface PagesProxyContext {
  request: Request;
  env: PagesProxyEnv;
}

const DEFAULT_API_ORIGIN = "https://devashish-api.devashish-api.workers.dev";

/**
 * Proxies same-origin Pages requests (`/api/*`, `/robots.txt`, `/sitemap.xml`)
 * to the backend Cloudflare Worker while preserving cookies and redirects so
 * Better Auth sessions and Google OAuth stay first-party.
 *
 * The visitor's IP is forwarded in `x-dph-client-ip` together with a shared
 * secret; any client-supplied copies of these headers are discarded first.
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
  headers.delete("x-forwarded-for");
  headers.delete("x-dph-client-ip");
  headers.delete("x-dph-proxy-secret");

  const clientIp = request.headers.get("cf-connecting-ip");
  if (clientIp) {
    headers.set("x-forwarded-for", clientIp);
    if (env.PROXY_SHARED_SECRET) {
      headers.set("x-dph-client-ip", clientIp);
      headers.set("x-dph-proxy-secret", env.PROXY_SHARED_SECRET);
    }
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

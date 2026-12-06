const BOOTSTRAP_CACHE_KEY =
  "https://cache.devashish.internal/api/consultancy/bootstrap";

function getEdgeCache(): Cache | null {
  try {
    if (typeof caches !== "undefined" && "default" in caches) {
      return (caches as unknown as { default: Cache }).default;
    }
  } catch {
    // Ignore in environments without Cloudflare Cache API (e.g. Vitest)
  }
  return null;
}

export async function readBootstrapCache(): Promise<Response | null> {
  const cache = getEdgeCache();
  if (!cache) return null;
  try {
    const match = await cache.match(BOOTSTRAP_CACHE_KEY);
    return match ? match.clone() : null;
  } catch {
    return null;
  }
}

export async function writeBootstrapCache(bodyJson: string): Promise<void> {
  const cache = getEdgeCache();
  if (!cache) return;
  try {
    const res = new Response(bodyJson, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
    await cache.put(BOOTSTRAP_CACHE_KEY, res);
  } catch {
    // Ignore cache write errors
  }
}

export async function invalidateConsultancyBootstrapCache(): Promise<void> {
  const cache = getEdgeCache();
  if (!cache) return;
  try {
    await cache.delete(BOOTSTRAP_CACHE_KEY);
  } catch {
    // Ignore cache delete errors
  }
}

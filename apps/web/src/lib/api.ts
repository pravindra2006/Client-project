import type { ApiResponse } from "@devashish/shared";

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL as string | undefined;
  if (!configured) return "";
  // In local Vite dev, relative /api uses vite.config.ts proxy seamlessly
  if (
    typeof window !== "undefined" &&
    window.location.hostname === "localhost" &&
    configured.includes("localhost:8787")
  ) {
    return "";
  }
  return configured.replace(/\/$/, "");
}

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export async function apiFetch<T, M = Record<string, unknown>>(
  path: string,
  init?: RequestInit,
): Promise<{ data: T; meta?: M }> {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init?.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await res.json().catch(() => null)) as ApiResponse<
    T,
    M
  > | null;

  if (!res.ok || !payload || !payload.success) {
    throw new ApiClientError(
      payload && !payload.success ? payload.error.code : "API_ERROR",
      payload && !payload.success
        ? payload.error.message
        : `Request failed with status ${res.status}`,
      res.status,
    );
  }

  return { data: payload.data, meta: payload.meta };
}

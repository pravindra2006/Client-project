import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { ApiErrorResponse, ApiSuccessResponse } from "@devashish/shared";

export function jsonSuccess<T, M = Record<string, unknown>>(
  c: Context,
  data: T,
  options?: { meta?: M; status?: ContentfulStatusCode },
) {
  const body: ApiSuccessResponse<T, M> = options?.meta
    ? { success: true, data, meta: options.meta }
    : { success: true, data };
  return c.json(body, options?.status ?? 200);
}

export function jsonError(
  c: Context,
  code: string,
  message: string,
  status: ContentfulStatusCode = 400,
) {
  const body: ApiErrorResponse = {
    success: false,
    error: { code, message },
  };
  return c.json(body, status);
}

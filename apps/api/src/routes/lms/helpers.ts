import type { Context } from "hono";
import type { WorkerBindings } from "../../env";
import { getApiBaseUrl } from "../../lib/http";
import { createSignedR2Token } from "../../lib/security";

export function getWatermarkIdentity(user: {
  email: string;
  phone: string | null;
  id: string;
}): string {
  return user.email || user.phone || user.id;
}

export async function createPrivateStreamUrl(
  c: Context<{ Bindings: WorkerBindings }>,
  key: string,
  userId: string,
): Promise<string | null> {
  if (!c.env.R2_SIGNING_SECRET) return null;
  const token = await createSignedR2Token({
    key,
    userId,
    secret: c.env.R2_SIGNING_SECRET,
    ttlSeconds: 60,
  });
  return `${getApiBaseUrl(c)}/api/storage/private/stream?token=${encodeURIComponent(token)}`;
}

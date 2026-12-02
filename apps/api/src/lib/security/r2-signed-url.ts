import type { R2SignedTokenPayload } from "../../types";
import {
  fromBase64Url,
  signHmacSha256Base64Url,
  toBase64Url,
  verifyHmacSha256Base64Url,
} from "./crypto";

const encoder = new TextEncoder();

/**
 * Generates an HMAC-SHA256 60-second signed token for Cloudflare R2 private streams.
 */
export async function createSignedR2Token(params: {
  key: string;
  userId: string;
  secret: string;
  ttlSeconds?: number;
}): Promise<string> {
  const ttl = Math.min(params.ttlSeconds ?? 60, 60);
  const payload: R2SignedTokenPayload = {
    key: params.key,
    userId: params.userId,
    exp: Math.floor(Date.now() / 1000) + ttl,
  };
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const sigB64 = await signHmacSha256Base64Url(payloadB64, params.secret);
  return `${payloadB64}.${sigB64}`;
}

/**
 * Verifies a 60-second R2 stream token in constant time via Web Crypto.
 */
export async function verifySignedR2Token(
  token: string,
  secret: string,
): Promise<R2SignedTokenPayload | null> {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const valid = await verifyHmacSha256Base64Url(payloadB64, sigB64, secret);
    if (!valid) return null;

    const decoded = new TextDecoder().decode(fromBase64Url(payloadB64));
    const parsed = JSON.parse(decoded) as R2SignedTokenPayload;
    if (
      !parsed.key ||
      !parsed.userId ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

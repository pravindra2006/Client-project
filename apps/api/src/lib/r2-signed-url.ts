export interface R2SignedTokenPayload {
  key: string;
  userId: string;
  exp: number;
}

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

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
  const cryptoKey = await importHmacKey(params.secret);
  const sigBuffer = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    encoder.encode(payloadB64),
  );
  const sigB64 = toBase64Url(new Uint8Array(sigBuffer));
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
    const cryptoKey = await importHmacKey(secret);
    const sigBytes = fromBase64Url(sigB64);
    const sigBuffer = new ArrayBuffer(sigBytes.byteLength);
    new Uint8Array(sigBuffer).set(sigBytes);
    const valid = await crypto.subtle.verify(
      "HMAC",
      cryptoKey,
      sigBuffer,
      encoder.encode(payloadB64),
    );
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

const encoder = new TextEncoder();

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function fromBase64Url(input: string): Uint8Array {
  const padded =
    input.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function hexToBytes(hex: string): Uint8Array | null {
  const clean = hex.trim().toLowerCase();
  if (
    clean.length === 0 ||
    clean.length % 2 !== 0 ||
    !/^[0-9a-f]+$/.test(clean)
  ) {
    return null;
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return bytes;
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function importHmacKey(
  secret: string,
  usages: KeyUsage[] = ["sign", "verify"],
): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usages,
  );
}

export async function signHmacSha256Hex(
  data: string,
  secret: string,
): Promise<string> {
  const key = await importHmacKey(secret, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return toHex(sig);
}

export async function verifyHmacSha256Hex(
  payload: string,
  signatureHex: string,
  secret: string,
): Promise<boolean> {
  if (!secret || !signatureHex) return false;
  const sigBytes = hexToBytes(signatureHex);
  if (!sigBytes) return false;

  const key = await importHmacKey(secret, ["verify"]);
  const sigBuffer = new ArrayBuffer(sigBytes.byteLength);
  new Uint8Array(sigBuffer).set(sigBytes);

  return crypto.subtle.verify("HMAC", key, sigBuffer, encoder.encode(payload));
}

export async function signHmacSha256Base64Url(
  payload: string,
  secret: string,
): Promise<string> {
  const key = await importHmacKey(secret, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return toBase64Url(new Uint8Array(sig));
}

export async function verifyHmacSha256Base64Url(
  payload: string,
  sigBase64Url: string,
  secret: string,
): Promise<boolean> {
  if (!secret || !sigBase64Url) return false;
  try {
    const key = await importHmacKey(secret, ["verify"]);
    const sigBytes = fromBase64Url(sigBase64Url);
    const sigBuffer = new ArrayBuffer(sigBytes.byteLength);
    new Uint8Array(sigBuffer).set(sigBytes);
    return crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      encoder.encode(payload),
    );
  } catch {
    return false;
  }
}

/**
 * Generates a deterministic valid UUIDv4-formatted identifier from any seed key.
 */
export function deterministicUuid(seed: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  let h3 = 0xdeadbeef;
  let h4 = 0xcafebabe;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
    h3 = Math.imul(h3 ^ (ch * 31), 0xc2b2ae35) >>> 0;
    h4 = Math.imul(h4 ^ (ch + 7), 0x27d4eb2f) >>> 0;
  }
  const p1 = h1.toString(16).padStart(8, "0");
  const p2 = (h2 >>> 16).toString(16).padStart(4, "0");
  const p3 = (0x4000 | (h2 & 0x0fff)).toString(16).padStart(4, "0");
  const p4 = (0x8000 | (h3 & 0x3fff)).toString(16).padStart(4, "0");
  const p5 =
    ((h3 >>> 16) & 0xffff).toString(16).padStart(4, "0") +
    h4.toString(16).padStart(8, "0");
  return `${p1}-${p2}-${p3}-${p4}-${p5}`;
}

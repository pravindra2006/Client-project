import {
  deterministicUuid,
  fromBase64Url,
  signHmacSha256Hex,
  toBase64Url,
  constantTimeEqual,
} from "../security";
import type { WorkerBindings } from "../../env";
import type { User } from "../../generated/prisma/client";
import type { PreviewRow, PreviewTokenPayload } from "../../types";
import { getPreviewStore } from "./seed-state";

const PREVIEW_COOKIE_NAME = "dph_preview_admin";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const encoder = new TextEncoder();

function getPreviewSigningSecret(env: WorkerBindings): string {
  // Preview mode only ever runs without a D1 binding (local development), see
  // isPreviewAuthEnabled. A random per-isolate secret is used when none is set,
  // so cookies can never be forged from a value published in this repository.
  const configured = env.BETTER_AUTH_SECRET || env.PREVIEW_ADMIN_PASSWORD;
  return `${configured || getRandomPreviewSecret()}::dph-preview-admin`;
}

// Generated lazily: Workers forbid random values in global scope.
let randomPreviewSecret: string | null = null;
function getRandomPreviewSecret(): string {
  randomPreviewSecret ??= Array.from(
    crypto.getRandomValues(new Uint8Array(32)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
  return randomPreviewSecret;
}

export function isPreviewAuthEnabled(env: WorkerBindings): boolean {
  return !env.DB && env.LOCAL_PREVIEW_MODE === "true";
}

export async function hashPreviewPassword(
  email: string,
  password: string,
  env: WorkerBindings,
): Promise<string> {
  return signHmacSha256Hex(
    `${email.trim().toLowerCase()}::${password}`,
    getPreviewSigningSecret(env),
  );
}

function verifyPreviewAdminCredentials(
  email: string,
  password: string,
  env: WorkerBindings,
): boolean {
  if (!isPreviewAuthEnabled(env)) return false;
  if (!env.PREVIEW_ADMIN_EMAIL?.trim() || !env.PREVIEW_ADMIN_PASSWORD) {
    return false;
  }
  const expectedEmail = env.PREVIEW_ADMIN_EMAIL.trim().toLowerCase();
  return (
    constantTimeEqual(email.trim().toLowerCase(), expectedEmail) &&
    constantTimeEqual(password, env.PREVIEW_ADMIN_PASSWORD)
  );
}

export function getPreviewAdminUser(env: WorkerBindings): User {
  const email = (
    env.PREVIEW_ADMIN_EMAIL || "admin@devashishperfumeryhouse.com"
  ).trim();
  return {
    id: deterministicUuid("user:preview-super-admin"),
    name: "Devashish Super Admin",
    email,
    emailVerified: true,
    image: null,
    phone: "+91 75668 06680",
    companyName: "Devashish Perfumery House",
    role: "super_admin",
    status: "active",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date(),
    planReminderSentAt: null,
  };
}

async function ensureSeededPreviewPassword(
  userId: string,
  cleanEmail: string,
  env: WorkerBindings,
) {
  const store = getPreviewStore();
  if (
    cleanEmail === "aarav@malwafragrances.in" &&
    !store.previewPasswords.has(userId)
  ) {
    store.previewPasswords.set(
      userId,
      await hashPreviewPassword(cleanEmail, "Partner@2026", env),
    );
  }
}

export async function authenticatePreviewUser(
  email: string,
  password: string,
  env: WorkerBindings,
): Promise<User | null> {
  if (!isPreviewAuthEnabled(env)) return null;
  if (verifyPreviewAdminCredentials(email, password, env)) {
    return getPreviewAdminUser(env);
  }

  const cleanEmail = email.trim().toLowerCase();
  const store = getPreviewStore();
  const matched = store.users.find(
    (u) => String(u.email ?? "").toLowerCase() === cleanEmail,
  );
  if (!matched) return null;

  const matchedId = String(matched.id);
  await ensureSeededPreviewPassword(matchedId, cleanEmail, env);

  const expectedHash = store.previewPasswords.get(matchedId);
  if (!expectedHash) return null;

  const candidateHash = await hashPreviewPassword(cleanEmail, password, env);
  if (!constantTimeEqual(expectedHash, candidateHash)) {
    return null;
  }
  return matched as unknown as User;
}

export async function registerPreviewMember(
  input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    companyName?: string;
  },
  env: WorkerBindings,
): Promise<
  { ok: true; user: User } | { ok: false; code: string; message: string }
> {
  if (!isPreviewAuthEnabled(env)) {
    return {
      ok: false,
      code: "PREVIEW_AUTH_DISABLED",
      message: "Preview authentication is disabled.",
    };
  }
  const cleanEmail = input.email.trim().toLowerCase();
  if (
    env.PREVIEW_ADMIN_EMAIL?.trim() &&
    cleanEmail === env.PREVIEW_ADMIN_EMAIL.trim().toLowerCase()
  ) {
    return {
      ok: false,
      code: "USER_ALREADY_EXISTS",
      message: "An account with this email already exists.",
    };
  }

  const store = getPreviewStore();
  if (
    store.users.some((u) => String(u.email ?? "").toLowerCase() === cleanEmail)
  ) {
    return {
      ok: false,
      code: "USER_ALREADY_EXISTS",
      message: "An account with this email already exists.",
    };
  }

  const now = new Date();
  const id = crypto.randomUUID();
  const user: User = {
    id,
    name: input.name.trim(),
    email: cleanEmail,
    emailVerified: true,
    image: null,
    phone: input.phone?.trim() || null,
    companyName: input.companyName?.trim() || null,
    role: "student",
    status: "active",
    createdAt: now,
    updatedAt: now,
    planReminderSentAt: null,
  };

  store.users.unshift(user as unknown as PreviewRow);
  store.previewPasswords.set(
    id,
    await hashPreviewPassword(cleanEmail, input.password, env),
  );
  return { ok: true, user };
}

export async function createPreviewSessionCookie(
  env: WorkerBindings,
  user?: Pick<User, "id" | "email" | "role">,
): Promise<string> {
  const target = user ?? getPreviewAdminUser(env);
  const payload: PreviewTokenPayload = {
    userId: target.id,
    email: target.email.trim().toLowerCase(),
    role: target.role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const sig = await signHmacSha256Hex(encoded, getPreviewSigningSecret(env));
  const value = `${encoded}.${sig}`;
  const isHttps = env.APP_URL?.startsWith("https://") ?? false;
  return `${PREVIEW_COOKIE_NAME}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}${isHttps ? "; Secure" : ""}`;
}

export function clearPreviewSessionCookie(): string {
  return `${PREVIEW_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

function parseCookieHeader(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return part.slice(idx + 1).trim();
  }
  return null;
}

export async function verifyPreviewSessionRequest(
  headers: Headers,
  env: WorkerBindings,
): Promise<User | null> {
  if (!isPreviewAuthEnabled(env)) return null;
  const raw = parseCookieHeader(headers.get("cookie"), PREVIEW_COOKIE_NAME);
  if (!raw) return null;

  const dotIdx = raw.indexOf(".");
  if (dotIdx <= 0) return null;
  const encoded = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!sig) return null;

  const expectedSig = await signHmacSha256Hex(
    encoded,
    getPreviewSigningSecret(env),
  );
  if (!constantTimeEqual(sig, expectedSig)) return null;

  try {
    const decoded = new TextDecoder().decode(fromBase64Url(encoded));
    const parsed = JSON.parse(decoded) as PreviewTokenPayload;
    if (!parsed || typeof parsed.exp !== "number" || parsed.exp < Date.now()) {
      return null;
    }
    const adminEmail = env.PREVIEW_ADMIN_EMAIL?.trim().toLowerCase();
    if (
      parsed.role === "super_admin" &&
      adminEmail &&
      env.PREVIEW_ADMIN_PASSWORD &&
      parsed.email.toLowerCase() === adminEmail
    ) {
      return getPreviewAdminUser(env);
    }

    const found = getPreviewStore().users.find(
      (u) =>
        String(u.id) === parsed.userId &&
        String(u.email ?? "").toLowerCase() === parsed.email.toLowerCase(),
    );
    return found ? (found as unknown as User) : null;
  } catch {
    return null;
  }
}

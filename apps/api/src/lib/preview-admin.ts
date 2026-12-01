import type { DbClient } from "../db/prisma";
import type { WorkerBindings } from "../env";
import type { User } from "../generated/prisma/client";
import {
  PREVIEW_CATEGORIES,
  PREVIEW_CMS_PAGES,
  PREVIEW_GALLERY,
  PREVIEW_IDENTITY,
  PREVIEW_NAV,
  PREVIEW_PACKAGES,
  PREVIEW_PRODUCTS,
  PREVIEW_SECTIONS,
  PREVIEW_TESTIMONIALS,
} from "./preview-data";
import {
  DEFAULT_CONSULTANCY_CONFIG,
  FULL_VENDOR_DIRECTORY,
} from "./vendor-directory";

const PREVIEW_COOKIE_NAME = "dph_preview_admin";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

interface PreviewTokenPayload {
  userId: string;
  email: string;
  role: "student" | "admin" | "super_admin";
  exp: number;
}

type PreviewRow = Record<string, unknown>;

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function getPreviewSigningSecret(env: WorkerBindings): string {
  return `${env.BETTER_AUTH_SECRET || env.PREVIEW_ADMIN_PASSWORD || "local-preview"}::dph-preview-admin`;
}

async function signHmacHex(data: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return toHex(sig);
}

/**
 * Generates a deterministic valid UUIDv4-formatted identifier from any key
 * so Admin Zod validators (`z.string().uuid()`) accept preview records cleanly.
 */
function deterministicUuid(seed: string): string {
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

export function isPreviewAuthEnabled(env: WorkerBindings): boolean {
  return !env.DATABASE_URL && env.LOCAL_PREVIEW_MODE === "true";
}

function hashPreviewPassword(email: string, password: string): string {
  return `${email.trim().toLowerCase()}::${password}`;
}

export function verifyPreviewCredentials(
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

export function authenticatePreviewUser(
  email: string,
  password: string,
  env: WorkerBindings,
): User | null {
  if (!isPreviewAuthEnabled(env)) return null;
  if (verifyPreviewCredentials(email, password, env)) {
    return getPreviewAdminUser(env);
  }

  const cleanEmail = email.trim().toLowerCase();
  const store = getPreviewStore();
  const matched = store.users.find(
    (u) => String(u.email ?? "").toLowerCase() === cleanEmail,
  );
  if (!matched) return null;

  const expectedHash = store.previewPasswords.get(String(matched.id));
  if (
    !expectedHash ||
    !constantTimeEqual(expectedHash, hashPreviewPassword(cleanEmail, password))
  ) {
    return null;
  }
  return matched as unknown as User;
}

export function registerPreviewMember(
  input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    companyName?: string;
  },
  env: WorkerBindings,
): { ok: true; user: User } | { ok: false; code: string; message: string } {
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
  };

  store.users.unshift(user as unknown as PreviewRow);
  store.previewPasswords.set(
    id,
    hashPreviewPassword(cleanEmail, input.password),
  );
  return { ok: true, user };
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
  };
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
  const encoded = btoa(JSON.stringify(payload))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
  const sig = await signHmacHex(encoded, getPreviewSigningSecret(env));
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

  const expectedSig = await signHmacHex(encoded, getPreviewSigningSecret(env));
  if (!constantTimeEqual(sig, expectedSig)) return null;

  try {
    const padded =
      encoded.replaceAll("-", "+").replaceAll("_", "/") +
      "=".repeat((4 - (encoded.length % 4)) % 4);
    const parsed = JSON.parse(atob(padded)) as PreviewTokenPayload;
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

// =============================================================================
// In-Memory Local Preview Store + Lightweight Prisma-Compatible Delegate Engine
// =============================================================================

interface PreviewDatabaseState {
  siteSettings: PreviewRow[];
  homepageSections: PreviewRow[];
  navigationItems: PreviewRow[];
  cmsPages: PreviewRow[];
  testimonials: PreviewRow[];
  galleryItems: PreviewRow[];
  categories: PreviewRow[];
  products: PreviewRow[];
  packages: PreviewRow[];
  packageModules: PreviewRow[];
  modules: PreviewRow[];
  lessons: PreviewRow[];
  lessonResources: PreviewRow[];
  supplierResources: PreviewRow[];
  liveClasses: PreviewRow[];
  consultationBookings: PreviewRow[];
  users: PreviewRow[];
  previewPasswords: Map<string, string>;
  enrollments: PreviewRow[];
  learningProgress: PreviewRow[];
  payments: PreviewRow[];
  webhookEvents: PreviewRow[];
  enquiries: PreviewRow[];
  activityLogs: PreviewRow[];
}

function buildInitialPreviewState(): PreviewDatabaseState {
  const now = new Date();
  const catIdMap = new Map<string, string>();

  const categories = PREVIEW_CATEGORIES.map((cat) => {
    const uuid = deterministicUuid(`cat:${cat.id}`);
    catIdMap.set(cat.id, uuid);
    return { ...cat, id: uuid, createdAt: now, updatedAt: now };
  });

  const products = PREVIEW_PRODUCTS.map((prod) => ({
    ...prod,
    id: deterministicUuid(`prod:${prod.id}`),
    categoryId:
      catIdMap.get(prod.categoryId) ??
      deterministicUuid(`cat:${prod.categoryId}`),
    createdAt: now,
    updatedAt: now,
  }));

  const mod1 = deterministicUuid("mod:1");
  const mod2 = deterministicUuid("mod:2");
  const mod3 = deterministicUuid("mod:3");

  const modules: PreviewRow[] = [
    {
      id: mod1,
      moduleNumber: 1,
      title: "Verified City Vendor Directory Access",
      summary:
        "Perfume & attar compounders, bamboo sticks, wood powder, jiggit & premix suppliers across major Indian hubs.",
      sortOrder: 1,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: mod2,
      moduleNumber: 2,
      title: "Social Media, Reels & Brand Growth Agencies",
      summary:
        "Vetted Instagram, YouTube, packaging print houses and marketplace creative partners for fragrance brands.",
      sortOrder: 2,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: mod3,
      moduleNumber: 3,
      title: "Machinery, Compliance & Margin Scaling",
      summary:
        "Automatic agarbatti/dhoop machinery dealers plus GST, GS1 barcode and LMPC setup specialists.",
      sortOrder: 3,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const lessons: PreviewRow[] = [
    {
      id: deterministicUuid("lesson:1"),
      moduleId: mod1,
      title: "How to Negotiate MOQs & Verify Sample Consistency",
      durationMinutes: 18,
      videoPath: null,
      contentMd:
        "Checklist for requesting sample dipped sticks, verifying DEP carrier purity, and comparing city-wise landed freight.",
      sortOrder: 1,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const pkgIdMap = new Map<string, string>();
  const packageModules: PreviewRow[] = [];
  const packages = PREVIEW_PACKAGES.map((pkg, idx) => {
    const uuid = deterministicUuid(`pkg:${pkg.id}`);
    pkgIdMap.set(pkg.id, uuid);
    const linkedMods =
      idx === 0 ? [mod1] : idx === 1 ? [mod1, mod2] : [mod1, mod2, mod3];
    for (const mId of linkedMods) {
      packageModules.push({
        id: deterministicUuid(`pm:${uuid}:${mId}`),
        packageId: uuid,
        moduleId: mId,
      });
    }
    return { ...pkg, id: uuid, createdAt: now, updatedAt: now };
  });

  const adminUser = {
    ...getPreviewAdminUser({
      PREVIEW_ADMIN_EMAIL: "admin@devashishperfumeryhouse.com",
    }),
  };

  const subscriberId = deterministicUuid("user:preview-subscriber");
  const users: PreviewRow[] = [
    adminUser as unknown as PreviewRow,
    {
      id: subscriberId,
      name: "Aarav Deshmukh",
      email: "aarav@malwafragrances.in",
      emailVerified: true,
      image: null,
      phone: "+91 98265 11204",
      companyName: "Malwa Fragrances & Sticks",
      role: "student",
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const defaultPkgUuid =
    packages[1]?.id ?? packages[0]?.id ?? deterministicUuid("pkg:fallback");
  const paymentId = deterministicUuid("pay:preview-1");
  const payments: PreviewRow[] = [
    {
      id: paymentId,
      userId: subscriberId,
      packageId: defaultPkgUuid,
      razorpayOrderId: "order_preview_2026_001",
      razorpayPaymentId: "pay_preview_2026_001",
      amountPaise: 999900,
      currency: "INR",
      status: "captured",
      verifiedAt: now,
      refundedAt: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const enrollments: PreviewRow[] = [
    {
      id: deterministicUuid("enr:preview-1"),
      userId: subscriberId,
      packageId: defaultPkgUuid,
      paymentId,
      status: "active",
      startedAt: now,
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      consultationCreditsRemaining: 2,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const liveClasses: PreviewRow[] = [
    {
      id: deterministicUuid("live:preview-1"),
      packageId: defaultPkgUuid,
      title: "Live City Sourcing & Margin Strategy Workshop",
      description:
        "Interactive Q&A with Mr. Ashish Vyas on choosing Indore, Kannauj & Bengaluru raw material partners.",
      scheduledAt: nextWeek,
      meetingUrl: "https://meet.google.com/devashish-advisory",
      status: "scheduled",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const consultationBookings: PreviewRow[] = [
    {
      id: deterministicUuid("booking:preview-1"),
      userId: subscriberId,
      packageId: defaultPkgUuid,
      topic: "Launching a 12-SKU Premium Masala Stick Line in M.P.",
      preferredNotes: "Need box printer + DEP/perfume ratio check",
      slotAt: nextWeek,
      status: "pending",
      meetingUrl: null,
      notes: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const enquiries: PreviewRow[] = [
    {
      id: deterministicUuid("enq:preview-1"),
      name: "Vikas Sharma",
      companyName: "Ujjain Sugandh Enterprises",
      businessType: "Agarbatti Manufacturer",
      email: "purchase@ujjainsugandh.in",
      phone: "+91 98262 77810",
      whatsapp: "+91 98262 77810",
      city: "Ujjain",
      productsJson: [
        { name: "DEV SANDAL SPECIAL", sku: "DPH-026", quantity: "25 Kg" },
        { name: "MAJESTIC MOGRA", sku: "DPH-051", quantity: "15 Kg" },
      ],
      quantityReq: "40 Kg Total",
      message: "Please share proforma invoice and transport dispatch schedule.",
      status: "new",
      adminNotes: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    siteSettings: [
      {
        id: deterministicUuid("setting:company_identity"),
        key: "company_identity",
        groupName: "identity",
        valueJson: { ...PREVIEW_IDENTITY },
        updatedBy: adminUser.id,
        updatedAt: now,
      },
      {
        id: deterministicUuid("setting:consultancy_config"),
        key: "consultancy_config",
        groupName: "consultancy",
        valueJson: { ...DEFAULT_CONSULTANCY_CONFIG },
        updatedBy: adminUser.id,
        updatedAt: now,
      },
    ],
    homepageSections: PREVIEW_SECTIONS.map((s) => ({
      ...s,
      id: deterministicUuid(`sec:${s.sectionKey}`),
      updatedAt: now,
    })),
    navigationItems: PREVIEW_NAV.map((n) => ({
      ...n,
      id: deterministicUuid(`nav:${n.id}`),
      updatedAt: now,
    })),
    cmsPages: Object.entries(PREVIEW_CMS_PAGES).map(([slug, page]) => ({
      id: deterministicUuid(`page:${slug}`),
      slug,
      vertical: "main",
      title: page.title,
      contentJson: page.contentJson,
      metaTitle: page.title,
      metaDescription: null,
      isPublished: true,
      updatedAt: now,
    })),
    testimonials: PREVIEW_TESTIMONIALS.map((t) => ({
      ...t,
      id: deterministicUuid(`test:${t.id}`),
      updatedAt: now,
    })),
    galleryItems: PREVIEW_GALLERY.map((g) => ({
      ...g,
      id: deterministicUuid(`gal:${g.id}`),
      updatedAt: now,
    })),
    categories,
    products,
    packages,
    packageModules,
    modules,
    lessons,
    lessonResources: [],
    supplierResources: FULL_VENDOR_DIRECTORY.map((v) => ({
      ...v,
      id: deterministicUuid(`ven:${v.id}`),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    })),
    liveClasses,
    consultationBookings,
    users,
    previewPasswords: new Map([
      [
        subscriberId,
        hashPreviewPassword("aarav@malwafragrances.in", "Partner@2026"),
      ],
    ]),
    enrollments,
    learningProgress: [],
    payments,
    webhookEvents: [],
    enquiries,
    activityLogs: [
      {
        id: deterministicUuid("log:preview-init"),
        actorId: adminUser.id,
        action: "LOCAL_PREVIEW_READY",
        entityType: "system",
        entityId: "preview-store",
        diffJson: { mode: "local_preview_in_memory" },
        ipAddress: "127.0.0.1",
        createdAt: now,
      },
    ],
  };
}

let previewStateSingleton: PreviewDatabaseState | null = null;

export function getPreviewStore(): PreviewDatabaseState {
  if (!previewStateSingleton) {
    previewStateSingleton = buildInitialPreviewState();
  }
  return previewStateSingleton;
}

const previewMediaMap = new Map<
  string,
  { body: ArrayBuffer; contentType: string }
>();

export function putPreviewMediaObject(
  key: string,
  body: ArrayBuffer,
  contentType: string,
): void {
  previewMediaMap.set(key, { body, contentType });
}

export function getPreviewMediaObject(
  key: string,
): { body: ArrayBuffer; contentType: string } | null {
  return previewMediaMap.get(key) ?? null;
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() - b.getTime();
  }
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean")
    return Number(a) - Number(b);
  return String(a).localeCompare(String(b));
}

function matchesCondition(value: unknown, cond: unknown): boolean {
  if (cond === undefined) return true;
  if (
    cond === null ||
    typeof cond !== "object" ||
    cond instanceof Date ||
    Array.isArray(cond)
  ) {
    if (value instanceof Date && cond instanceof Date) {
      return value.getTime() === cond.getTime();
    }
    return value === cond;
  }

  const c = cond as Record<string, unknown>;
  if ("in" in c && Array.isArray(c.in)) {
    return c.in.includes(value);
  }
  if ("gt" in c) {
    return compareValues(value, c.gt) > 0;
  }
  if ("gte" in c) {
    return compareValues(value, c.gte) >= 0;
  }
  if ("lt" in c) {
    return compareValues(value, c.lt) < 0;
  }
  if ("equals" in c) {
    if (c.mode === "insensitive") {
      return (
        String(value ?? "").toLowerCase() ===
        String(c.equals ?? "").toLowerCase()
      );
    }
    return value === c.equals;
  }
  if ("contains" in c) {
    const needle = String(c.contains ?? "");
    const hay = String(value ?? "");
    return c.mode === "insensitive"
      ? hay.toLowerCase().includes(needle.toLowerCase())
      : hay.includes(needle);
  }
  if ("has" in c && Array.isArray(value)) {
    return value.includes(c.has);
  }
  return value === cond;
}

function matchesWhere(
  row: PreviewRow,
  where?: Record<string, unknown>,
): boolean {
  if (!where) return true;
  for (const [key, cond] of Object.entries(where)) {
    if (cond === undefined) continue;
    if (key === "OR" && Array.isArray(cond)) {
      const ok = cond.some((sub) =>
        matchesWhere(row, sub as Record<string, unknown>),
      );
      if (!ok) return false;
      continue;
    }
    if (!matchesCondition(row[key], cond)) return false;
  }
  return true;
}

function sortRows<T extends PreviewRow>(
  rows: T[],
  orderBy?:
    Record<string, "asc" | "desc"> | Array<Record<string, "asc" | "desc">>,
): T[] {
  if (!orderBy) return rows;
  const specs = Array.isArray(orderBy) ? orderBy : [orderBy];
  return [...rows].sort((a, b) => {
    for (const spec of specs) {
      for (const [field, dir] of Object.entries(spec)) {
        const cmp = compareValues(a[field], b[field]);
        if (cmp !== 0) return dir === "desc" ? -cmp : cmp;
      }
    }
    return 0;
  });
}

function projectRow(
  row: PreviewRow,
  args?: {
    select?: Record<string, boolean>;
    include?: Record<string, unknown>;
  },
  enrich?: (r: PreviewRow, include?: Record<string, unknown>) => PreviewRow,
): PreviewRow {
  const enriched = enrich ? enrich({ ...row }, args?.include) : { ...row };
  if (args?.select) {
    const out: PreviewRow = {};
    for (const [k, enabled] of Object.entries(args.select)) {
      if (enabled) out[k] = enriched[k];
    }
    return out;
  }
  return enriched;
}

function createDelegate(
  getRows: () => PreviewRow[],
  setRows: (next: PreviewRow[]) => void,
  opts?: {
    defaults?: () => PreviewRow;
    enrich?: (r: PreviewRow, include?: Record<string, unknown>) => PreviewRow;
  },
) {
  return {
    async findMany(args?: {
      where?: Record<string, unknown>;
      orderBy?:
        Record<string, "asc" | "desc"> | Array<Record<string, "asc" | "desc">>;
      skip?: number;
      take?: number;
      select?: Record<string, boolean>;
      include?: Record<string, unknown>;
    }) {
      let rows = getRows().filter((r) => matchesWhere(r, args?.where));
      rows = sortRows(rows, args?.orderBy);
      const start = args?.skip ?? 0;
      const end = args?.take !== undefined ? start + args.take : undefined;
      return rows
        .slice(start, end)
        .map((r) => projectRow(r, args, opts?.enrich));
    },

    async findFirst(args?: {
      where?: Record<string, unknown>;
      orderBy?: Record<string, "asc" | "desc">;
      select?: Record<string, boolean>;
      include?: Record<string, unknown>;
    }) {
      let rows = getRows().filter((r) => matchesWhere(r, args?.where));
      rows = sortRows(rows, args?.orderBy);
      const first = rows[0];
      return first ? projectRow(first, args, opts?.enrich) : null;
    },

    async findUnique(args: {
      where: Record<string, unknown>;
      select?: Record<string, boolean>;
      include?: Record<string, unknown>;
    }) {
      const found = getRows().find((r) => matchesWhere(r, args.where));
      return found ? projectRow(found, args, opts?.enrich) : null;
    },

    async count(args?: { where?: Record<string, unknown> }) {
      return getRows().filter((r) => matchesWhere(r, args?.where)).length;
    },

    async create(args: { data: PreviewRow }) {
      const now = new Date();
      const row: PreviewRow = {
        id: crypto.randomUUID(),
        ...(opts?.defaults ? opts.defaults() : {}),
        ...args.data,
        createdAt: args.data.createdAt ?? now,
        updatedAt: args.data.updatedAt ?? now,
      };
      setRows([...getRows(), row]);
      return projectRow(row, undefined, opts?.enrich);
    },

    async createMany(args: { data: PreviewRow[] }) {
      const now = new Date();
      const next = [...getRows()];
      for (const item of args.data) {
        next.push({
          id: crypto.randomUUID(),
          ...(opts?.defaults ? opts.defaults() : {}),
          ...item,
          createdAt: item.createdAt ?? now,
          updatedAt: item.updatedAt ?? now,
        });
      }
      setRows(next);
      return { count: args.data.length };
    },

    async update(args: { where: Record<string, unknown>; data: PreviewRow }) {
      const rows = getRows();
      const idx = rows.findIndex((r) => matchesWhere(r, args.where));
      if (idx === -1) {
        throw new Error("Preview record not found for update.");
      }
      const updated: PreviewRow = {
        ...rows[idx],
        ...args.data,
        updatedAt: new Date(),
      };
      const copy = [...rows];
      copy[idx] = updated;
      setRows(copy);
      return projectRow(updated, undefined, opts?.enrich);
    },

    async updateMany(args: {
      where?: Record<string, unknown>;
      data: PreviewRow;
    }) {
      let count = 0;
      const copy = getRows().map((row) => {
        if (matchesWhere(row, args.where)) {
          count += 1;
          return { ...row, ...args.data, updatedAt: new Date() };
        }
        return row;
      });
      setRows(copy);
      return { count };
    },

    async upsert(args: {
      where: Record<string, unknown>;
      update: PreviewRow;
      create: PreviewRow;
    }) {
      const rows = getRows();
      const idx = rows.findIndex((r) => matchesWhere(r, args.where));
      if (idx !== -1) {
        const updated: PreviewRow = {
          ...rows[idx],
          ...args.update,
          updatedAt: new Date(),
        };
        const copy = [...rows];
        copy[idx] = updated;
        setRows(copy);
        return projectRow(updated, undefined, opts?.enrich);
      }
      const now = new Date();
      const created: PreviewRow = {
        id: crypto.randomUUID(),
        ...(opts?.defaults ? opts.defaults() : {}),
        ...args.create,
        createdAt: now,
        updatedAt: now,
      };
      setRows([...rows, created]);
      return projectRow(created, undefined, opts?.enrich);
    },

    async delete(args: { where: Record<string, unknown> }) {
      const rows = getRows();
      const idx = rows.findIndex((r) => matchesWhere(r, args.where));
      if (idx === -1) {
        throw new Error("Preview record not found for delete.");
      }
      const removed = rows[idx];
      setRows([...rows.slice(0, idx), ...rows.slice(idx + 1)]);
      return removed;
    },

    async deleteMany(args?: { where?: Record<string, unknown> }) {
      const rows = getRows();
      const kept = rows.filter((r) => !matchesWhere(r, args?.where));
      setRows(kept);
      return { count: rows.length - kept.length };
    },
  };
}

/**
 * Returns a local in-memory Prisma-compatible proxy for admin CRUD routes when
 * running in explicit `LOCAL_PREVIEW_MODE=true` without a Neon `DATABASE_URL`.
 */
export function getPreviewPrismaClient(): DbClient {
  const s = getPreviewStore();

  const client = {
    siteSetting: createDelegate(
      () => s.siteSettings,
      (v) => {
        s.siteSettings = v;
      },
    ),
    homepageSection: createDelegate(
      () => s.homepageSections,
      (v) => {
        s.homepageSections = v;
      },
    ),
    navigationItem: createDelegate(
      () => s.navigationItems,
      (v) => {
        s.navigationItems = v;
      },
    ),
    cmsPage: createDelegate(
      () => s.cmsPages,
      (v) => {
        s.cmsPages = v;
      },
    ),
    testimonial: createDelegate(
      () => s.testimonials,
      (v) => {
        s.testimonials = v;
      },
    ),
    galleryItem: createDelegate(
      () => s.galleryItems,
      (v) => {
        s.galleryItems = v;
      },
    ),
    category: createDelegate(
      () => s.categories,
      (v) => {
        s.categories = v;
      },
      { defaults: () => ({ parentId: null, isActive: true, sortOrder: 0 }) },
    ),
    product: createDelegate(
      () => s.products,
      (v) => {
        s.products = v;
      },
      {
        defaults: () => ({
          industries: [],
          packagingSizes: [],
          specificationsJson: {},
          imagesJson: [],
          showPrice: false,
          isFeatured: false,
          status: "published",
        }),
        enrich: (row, include) => {
          if (include?.category) {
            return {
              ...row,
              category:
                s.categories.find((c) => c.id === row.categoryId) ?? null,
            };
          }
          return row;
        },
      },
    ),
    package: createDelegate(
      () => s.packages,
      (v) => {
        s.packages = v;
      },
      {
        enrich: (row, include) => {
          if (include?.packageModules) {
            return {
              ...row,
              packageModules: s.packageModules.filter(
                (pm) => pm.packageId === row.id,
              ),
            };
          }
          return row;
        },
      },
    ),
    packageModule: createDelegate(
      () => s.packageModules,
      (v) => {
        s.packageModules = v;
      },
    ),
    module: createDelegate(
      () => s.modules,
      (v) => {
        s.modules = v;
      },
    ),
    lesson: createDelegate(
      () => s.lessons,
      (v) => {
        s.lessons = v;
      },
    ),
    lessonResource: createDelegate(
      () => s.lessonResources,
      (v) => {
        s.lessonResources = v;
      },
    ),
    supplierResource: createDelegate(
      () => s.supplierResources,
      (v) => {
        s.supplierResources = v;
      },
    ),
    liveClass: createDelegate(
      () => s.liveClasses,
      (v) => {
        s.liveClasses = v;
      },
    ),
    consultationBooking: createDelegate(
      () => s.consultationBookings,
      (v) => {
        s.consultationBookings = v;
      },
    ),
    user: createDelegate(
      () => s.users,
      (v) => {
        s.users = v;
      },
    ),
    enrollment: createDelegate(
      () => s.enrollments,
      (v) => {
        s.enrollments = v;
      },
      {
        enrich: (row, include) => {
          if (include?.package) {
            return {
              ...row,
              package: s.packages.find((p) => p.id === row.packageId) ?? null,
            };
          }
          return row;
        },
      },
    ),
    learningProgress: createDelegate(
      () => s.learningProgress,
      (v) => {
        s.learningProgress = v;
      },
    ),
    payment: createDelegate(
      () => s.payments,
      (v) => {
        s.payments = v;
      },
    ),
    webhookEvent: createDelegate(
      () => s.webhookEvents,
      (v) => {
        s.webhookEvents = v;
      },
    ),
    enquiry: createDelegate(
      () => s.enquiries,
      (v) => {
        s.enquiries = v;
      },
    ),
    activityLog: createDelegate(
      () => s.activityLogs,
      (v) => {
        s.activityLogs = v;
      },
    ),
    async $transaction<T>(
      arg: ((tx: DbClient) => Promise<T>) | Array<Promise<unknown>>,
    ): Promise<T | unknown[]> {
      if (Array.isArray(arg)) {
        return Promise.all(arg);
      }
      return arg(client as unknown as DbClient);
    },
  };

  return client as unknown as DbClient;
}

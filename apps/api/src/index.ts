import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import {
  legacyRedirectFor,
  loginRedirectFor,
  loginSchema,
} from "@devashish/shared";
import { z } from "zod";
import type {
  ExecutionContext,
  ScheduledController,
} from "@cloudflare/workers-types";
import type { WorkerBindings } from "./env";
import { runPlanReminders } from "./domains/coupons/coupon.service";
import { reconcilePayments } from "./routes/payments/activate-enrollment";
import {
  createAuth,
  getDbClientFromEnv,
  isGoogleAuthEnabled,
} from "./lib/auth";
import { jsonError, jsonSuccess, resolvePrismaContext } from "./lib/http";
import { buildPageMeta, injectPageMeta } from "./lib/seo/page-meta";
import { API_CSP, rateLimit, requireTurnstile, SITE_CSP } from "./lib/security";
import {
  authenticatePreviewUser,
  clearPreviewSessionCookie,
  createPreviewSessionCookie,
  isPreviewAuthEnabled,
  registerPreviewMember,
  verifyPreviewSessionRequest,
} from "./lib/preview";
import { adminRoutes } from "./routes/admin";
import { cmsRoutes } from "./routes/cms";
import { consultancyPublicRoutes } from "./routes/consultancy";
import { enquiriesRoutes } from "./routes/enquiries";
import { lmsRoutes } from "./routes/lms";
import { packagesRoutes } from "./routes/packages";
import { paymentsRoutes } from "./routes/payments";
import { portalWorkspaceRoutes } from "./routes/portal";
import { productsRoutes } from "./routes/products";
import { seoRoutes } from "./routes/seo";
import { storageRoutes } from "./routes/storage";
import { studentRoutes } from "./routes/student";
import { webhooksRoutes } from "./routes/webhooks";

const previewSignUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(254),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128),
  phone: z.string().trim().max(24).optional(),
  companyName: z.string().trim().max(160).optional(),
});

const app = new Hono<{ Bindings: WorkerBindings }>();

app.onError((err, c) => {
  const prismaCode = (err as { code?: string })?.code;
  if (prismaCode === "P2025") {
    return jsonError(c, "NOT_FOUND", "Requested record was not found.", 404);
  }
  if (prismaCode === "P2002") {
    return jsonError(
      c,
      "DUPLICATE_RECORD",
      "A record with this unique value already exists.",
      409,
    );
  }
  if (prismaCode === "P2003" || prismaCode === "22P02") {
    return jsonError(
      c,
      "INVALID_REFERENCE",
      "Invalid identifier or referenced record.",
      400,
    );
  }
  console.error("[API Unhandled Error]", err);
  return jsonError(
    c,
    "INTERNAL_SERVER_ERROR",
    "Something went wrong on our side. Please try again in a moment.",
    500,
  );
});

// Security headers on every Worker response (API JSON, robots, sitemap, SPA
// HTML served via ASSETS). Static files also get them from web/public/_headers.
app.use(
  "*",
  secureHeaders({
    strictTransportSecurity: "max-age=31536000; includeSubDomains",
    xFrameOptions: "DENY",
    referrerPolicy: "strict-origin-when-cross-origin",
    crossOriginResourcePolicy: false,
    crossOriginOpenerPolicy: "same-origin-allow-popups",
    // CSP is set per response type below (API vs HTML).
    contentSecurityPolicy: undefined,
  }),
);
app.use("*", async (c, next) => {
  await next();
  if (!c.res.headers.has("Content-Security-Policy")) {
    const isHtml = (c.res.headers.get("Content-Type") ?? "").includes(
      "text/html",
    );
    c.res.headers.set("Content-Security-Policy", isHtml ? SITE_CSP : API_CSP);
  }
});

app.use(
  "/api/*",
  cors({
    origin: (origin, c) => {
      if (!origin) return "";
      const isLocal = [c.env.APP_URL, c.env.API_URL].every(
        (u) => !u || /^https?:\/\/(localhost|127\.0\.0\.1)/.test(u),
      );
      const allowed = [
        c.env.APP_URL,
        c.env.API_URL,
        "https://devashish-web.pages.dev",
        "https://devashish-api.devashish-api.workers.dev",
        ...(isLocal
          ? [
              "http://localhost:8787",
              "http://127.0.0.1:8787",
              "http://localhost:5173",
              "http://127.0.0.1:5173",
            ]
          : []),
      ].filter(Boolean);
      return allowed.includes(origin) ? origin : "";
    },
    credentials: true,
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "X-Turnstile-Token",
      "X-Razorpay-Signature",
      "X-Razorpay-Event-Id",
    ],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  }),
);

// Request size limits: 1 MB for JSON APIs, 52 MB for admin uploads.
app.use("/api/*", async (c, next) => {
  const isUpload = c.req.path === "/api/admin/storage/upload";
  return bodyLimit({
    maxSize: isUpload ? 52 * 1024 * 1024 : 1024 * 1024,
    onError: (ctx) =>
      jsonError(ctx, "PAYLOAD_TOO_LARGE", "Request body is too large.", 413),
  })(c, next);
});

// Abuse protection for unauthenticated writes and credential endpoints.
app.use("/api/enquiries", rateLimit("RL_FORMS", "enquiry"), requireTurnstile());
app.use(
  "/api/packages/consultancy-request",
  rateLimit("RL_FORMS", "consultancy-request"),
  requireTurnstile(),
);
app.use(
  "/api/consultancy/leads",
  rateLimit("RL_FORMS", "consultancy-lead"),
  requireTurnstile(),
);
app.use("/api/consultancy/navigator", rateLimit("RL_FORMS", "navigator"));
app.use("/api/consultancy/events", rateLimit("RL_EVENTS", "events"));
app.use("/api/payments/quote-coupon", rateLimit("RL_AUTH", "coupon"));
for (const path of [
  "/api/auth/sign-in/*",
  "/api/auth/sign-up/*",
  "/api/auth/request-password-reset",
  "/api/auth/reset-password",
]) {
  app.use(path, rateLimit("RL_AUTH", "auth"));
}

app.get("/api/health", (c) => {
  const databaseConfigured = Boolean(c.env.DB);
  return jsonSuccess(c, {
    status: "ok",
    runtime: "cloudflare-workers",
    databaseConfigured,
    previewMode: isPreviewAuthEnabled(c.env),
    googleAuthEnabled: isGoogleAuthEnabled(c.env),
    r2PrivateBound: Boolean(c.env.R2_PRIVATE),
  });
});

// Page metadata for the Cloudflare Pages middleware (apps/web/functions).
app.get("/api/seo/meta", async (c) => {
  const path = c.req.query("path") ?? "/";
  if (!path.startsWith("/") || path.length > 300) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid path.", 400);
  }
  const { prisma } = resolvePrismaContext(c.env);
  const meta = await buildPageMeta(prisma, c.env, path);
  c.header("Cache-Control", "public, max-age=60");
  return jsonSuccess(c, meta);
});

// Better Auth Handler (/api/auth/*)
app.on(["POST", "GET"], "/api/auth/*", async (c) => {
  const prisma = getDbClientFromEnv(c.env);
  if (!prisma) {
    if (isPreviewAuthEnabled(c.env)) {
      const subPath = c.req.path.replace(/^\/api\/auth/, "") || "/";

      if (c.req.method === "POST" && subPath === "/sign-in/email") {
        const parsed = loginSchema.safeParse(
          await c.req.json().catch(() => null),
        );
        if (!parsed.success) {
          return c.json(
            {
              code: "INVALID_EMAIL_OR_PASSWORD",
              message:
                parsed.error.issues[0]?.message ?? "Invalid email or password.",
            },
            401,
          );
        }

        const authedUser = await authenticatePreviewUser(
          parsed.data.email,
          parsed.data.password,
          c.env,
        );
        if (!authedUser) {
          return c.json(
            {
              code: "INVALID_EMAIL_OR_PASSWORD",
              message: "Invalid email or password.",
            },
            401,
          );
        }

        const cookie = await createPreviewSessionCookie(c.env, authedUser);
        c.header("Set-Cookie", cookie);
        return c.json({
          redirect: false,
          token: "preview-session-token",
          user: authedUser,
        });
      }

      if (c.req.method === "POST" && subPath === "/sign-up/email") {
        const parsed = previewSignUpSchema.safeParse(
          await c.req.json().catch(() => null),
        );
        if (!parsed.success) {
          return c.json(
            {
              code: "VALIDATION_ERROR",
              message:
                parsed.error.issues[0]?.message ??
                "Name, email, and password are required.",
            },
            400,
          );
        }

        const created = await registerPreviewMember(parsed.data, c.env);

        if (!created.ok) {
          return c.json(
            { code: created.code, message: created.message },
            created.code === "USER_ALREADY_EXISTS" ? 409 : 400,
          );
        }

        const cookie = await createPreviewSessionCookie(c.env, created.user);
        c.header("Set-Cookie", cookie);
        return c.json(
          {
            redirect: false,
            token: "preview-session-token",
            user: created.user,
          },
          200,
        );
      }

      if (c.req.method === "GET" && subPath === "/get-session") {
        const user = await verifyPreviewSessionRequest(
          c.req.raw.headers,
          c.env,
        );
        if (!user) {
          return c.json({ session: null, user: null }, 200);
        }
        return c.json(
          {
            session: {
              id: "preview-session-1",
              userId: user.id,
              expiresAt: new Date(
                Date.now() + 24 * 60 * 60 * 1000,
              ).toISOString(),
            },
            user,
          },
          200,
        );
      }

      if (c.req.method === "POST" && subPath === "/sign-out") {
        c.header("Set-Cookie", clearPreviewSessionCookie());
        return c.json({ success: true }, 200);
      }
    }

    return jsonError(
      c,
      "DATABASE_NOT_CONFIGURED",
      "Authentication service is temporarily unavailable.",
      503,
    );
  }
  if (c.req.method === "GET" && c.req.path === "/api/auth/error") {
    const appBase = (
      c.env.APP_URL || "https://devashish-web.pages.dev"
    ).replace(/\/$/, "");
    const reqUrl = new URL(c.req.url);
    const errorCode = reqUrl.searchParams.get("error") || "oauth_failed";
    const desc = reqUrl.searchParams.get("error_description");
    const params = new URLSearchParams({ error: errorCode });
    if (desc) params.set("error_description", desc);
    return c.redirect(`${appBase}/login?${params.toString()}`, 302);
  }
  const auth = createAuth(prisma, c.env);
  return auth.handler(c.req.raw);
});

app.route("/api/cms", cmsRoutes);
app.route("/api/products", productsRoutes);
app.route("/api/enquiries", enquiriesRoutes);
app.route("/api/packages", packagesRoutes);
app.route("/api/consultancy", consultancyPublicRoutes);
app.route("/api/portal", portalWorkspaceRoutes);
app.route("/api/student", studentRoutes);
app.route("/api/lms", lmsRoutes);
app.route("/api/payments", paymentsRoutes);
app.route("/api/webhooks", webhooksRoutes);
app.route("/api/storage", storageRoutes);
app.route("/api/admin", adminRoutes);
app.route("/", seoRoutes);

app.get("*", async (c) => {
  const reqUrl = new URL(c.req.url);
  if (
    c.env.APP_URL?.startsWith("https://") &&
    reqUrl.hostname.endsWith(".workers.dev") &&
    !c.req.path.startsWith("/api/")
  ) {
    const targetBase = c.env.APP_URL.replace(/\/$/, "");
    return c.redirect(`${targetBase}${c.req.path}${reqUrl.search}`, 302);
  }
  const legacy = legacyRedirectFor(c.req.path);
  if (legacy) return c.redirect(legacy, 301);
  const loginRedirect = loginRedirectFor(
    c.req.path,
    c.req.header("cookie") ?? null,
  );
  if (loginRedirect) return c.redirect(loginRedirect, 302);
  if (c.env.ASSETS) {
    const asset = await c.env.ASSETS.fetch(c.req.raw);
    const isPage =
      !/\.[a-z0-9]{2,5}$/i.test(c.req.path) &&
      (asset.headers.get("Content-Type") ?? "").includes("text/html");
    if (isPage) {
      // Per-URL title, description, canonical, Open Graph, JSON-LD and a real
      // 404 status for unknown URLs (the SPA itself renders the 404 page).
      const { prisma } = resolvePrismaContext(c.env);
      const meta = await buildPageMeta(prisma, c.env, c.req.path);
      return injectPageMeta(asset, meta);
    }
    // Re-wrap so headers are mutable for the security-header middleware.
    return new Response(asset.body, asset);
  }
  return c.notFound();
});

/**
 * Cron trigger (see wrangler.jsonc "triggers.crons"): emails users who signed up
 * a few days ago but never bought a plan, and reconciles interrupted payment
 * activations.
 */
async function scheduled(
  _controller: ScheduledController,
  env: WorkerBindings,
  ctx: ExecutionContext,
): Promise<void> {
  const prisma = getDbClientFromEnv(env);
  if (!prisma) {
    console.warn("[PlanReminder] DB binding missing; skipping run.");
    return;
  }
  ctx.waitUntil(
    runPlanReminders(prisma, env)
      .then((result) => console.log("[PlanReminder] run complete", result))
      .catch((err) => console.error("[PlanReminder] run failed", err)),
  );
  ctx.waitUntil(
    reconcilePayments(prisma)
      .then((result) => console.log("[Reconcile] run complete", result))
      .catch((err) => console.error("[Reconcile] run failed", err)),
  );
}

export default { fetch: app.fetch, scheduled };
export { app };

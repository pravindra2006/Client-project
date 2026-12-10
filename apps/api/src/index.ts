import { Hono } from "hono";
import { cors } from "hono/cors";
import { loginSchema } from "@devashish/shared";
import { z } from "zod";
import type {
  ExecutionContext,
  ScheduledController,
} from "@cloudflare/workers-types";
import type { WorkerBindings } from "./env";
import { runPlanReminders } from "./domains/coupons/coupon.service";
import {
  createAuth,
  getDbClientFromEnv,
  isGoogleAuthEnabled,
} from "./lib/auth";
import { jsonError, jsonSuccess } from "./lib/http";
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

app.use(
  "/api/*",
  cors({
    origin: (origin, c) => {
      if (!origin) return "";
      const allowed = [
        c.env.APP_URL,
        c.env.API_URL,
        "https://devashish-web.pages.dev",
        "https://devashish-api.devashish-api.workers.dev",
        "http://localhost:8787",
        "http://127.0.0.1:8787",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
      ].filter(Boolean);
      if (allowed.includes(origin)) return origin;
      if (/^https:\/\/[a-z0-9-]+\.devashish-web\.pages\.dev$/.test(origin)) {
        return origin;
      }
      return "";
    },
    credentials: true,
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "X-Razorpay-Signature",
      "X-Razorpay-Event-Id",
    ],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  }),
);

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

app.get("*", (c) => {
  const reqUrl = new URL(c.req.url);
  if (
    c.env.APP_URL?.startsWith("https://") &&
    reqUrl.hostname.endsWith(".workers.dev") &&
    !c.req.path.startsWith("/api/")
  ) {
    const targetBase = c.env.APP_URL.replace(/\/$/, "");
    return c.redirect(`${targetBase}${c.req.path}${reqUrl.search}`, 302);
  }
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.notFound();
});

/**
 * Cron trigger (see wrangler.jsonc "triggers.crons"): emails users who signed up
 * a few days ago but never bought a plan.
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
}

export default { fetch: app.fetch, scheduled };
export { app };

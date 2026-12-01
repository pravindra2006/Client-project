import { Hono } from "hono";
import { cors } from "hono/cors";
import type { WorkerBindings } from "./env";
import { createAuth } from "./lib/auth";
import { getDbClientFromEnv } from "./lib/guards";
import {
  authenticatePreviewUser,
  clearPreviewSessionCookie,
  createPreviewSessionCookie,
  isPreviewAuthEnabled,
  registerPreviewMember,
  verifyPreviewSessionRequest,
} from "./lib/preview-admin";
import { jsonError, jsonSuccess } from "./lib/response";
import { adminRoutes } from "./routes/admin";
import { cmsRoutes } from "./routes/cms";
import { enquiriesRoutes } from "./routes/enquiries";
import { lmsRoutes } from "./routes/lms";
import { packagesRoutes } from "./routes/packages";
import { paymentsRoutes } from "./routes/payments";
import { productsRoutes } from "./routes/products";
import { seoRoutes } from "./routes/seo";
import { storageRoutes } from "./routes/storage";
import { studentRoutes } from "./routes/student";
import { webhooksRoutes } from "./routes/webhooks";

const app = new Hono<{ Bindings: WorkerBindings }>();

app.use(
  "/api/*",
  cors({
    origin: (origin, c) => {
      const allowed = [
        c.env.APP_URL,
        "http://localhost:8787",
        "http://127.0.0.1:8787",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
      ].filter(Boolean);
      if (!origin || allowed.includes(origin)) {
        return origin || "*";
      }
      return c.env.APP_URL || "http://localhost:5173";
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
  const databaseConfigured = Boolean(c.env.DATABASE_URL);
  return jsonSuccess(c, {
    status: "ok",
    runtime: "cloudflare-workers",
    databaseConfigured,
    previewMode: !databaseConfigured && c.env.LOCAL_PREVIEW_MODE === "true",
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
        const body = (await c.req.json().catch(() => null)) as {
          email?: string;
          password?: string;
        } | null;
        const email = body?.email ?? "";
        const password = body?.password ?? "";

        const authedUser = authenticatePreviewUser(email, password, c.env);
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
        const body = (await c.req.json().catch(() => null)) as {
          name?: string;
          email?: string;
          password?: string;
          phone?: string;
          companyName?: string;
        } | null;

        if (!body?.name?.trim() || !body?.email?.trim() || !body?.password) {
          return c.json(
            {
              code: "VALIDATION_ERROR",
              message: "Name, email, and password are required.",
            },
            400,
          );
        }

        const created = registerPreviewMember(
          {
            name: body.name,
            email: body.email,
            password: body.password,
            phone: body.phone,
            companyName: body.companyName,
          },
          c.env,
        );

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
      "Neon DATABASE_URL is required for Better Auth.",
      503,
    );
  }
  const auth = createAuth(prisma, c.env);
  return auth.handler(c.req.raw);
});

app.route("/api/cms", cmsRoutes);
app.route("/api/products", productsRoutes);
app.route("/api/enquiries", enquiriesRoutes);
app.route("/api/packages", packagesRoutes);
app.route("/api/student", studentRoutes);
app.route("/api/lms", lmsRoutes);
app.route("/api/payments", paymentsRoutes);
app.route("/api/webhooks", webhooksRoutes);
app.route("/api/storage", storageRoutes);
app.route("/api/admin", adminRoutes);
app.route("/", seoRoutes);

export default app;
export { app };

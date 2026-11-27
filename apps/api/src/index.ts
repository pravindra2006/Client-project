import { Hono } from "hono";
import { cors } from "hono/cors";
import type { WorkerBindings } from "./env";
import { createAuth } from "./lib/auth";
import { getDbClientFromEnv } from "./lib/guards";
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

import { Hono } from "hono";
import {
  analyticsTrackSchema,
  businessAssessmentUpsertSchema,
  studioLeadCreateSchema,
} from "@devashish/shared";
import {
  createConsultancyLead,
  getMaskedMatchPreview,
  getPublishedBootstrapData,
  recordAnalyticsEvent,
  upsertBusinessAssessment,
} from "../../domains";
import type { WorkerBindings } from "../../env";
import { getAuthenticatedContext } from "../../lib/auth";
import {
  escapeHtml,
  getClientIp,
  jsonError,
  jsonSuccess,
  readBootstrapCache,
  resolvePrismaContext,
  sendTransactionalEmail,
  writeBootstrapCache,
} from "../../lib/http";
import { checkRateLimit } from "../../lib/security";

export const consultancyPublicRoutes = new Hono<{ Bindings: WorkerBindings }>();

consultancyPublicRoutes.get("/bootstrap", async (c) => {
  const previewDraft = c.req.query("preview") === "draft";
  let isAdmin = false;

  if (previewDraft) {
    const authCtx = await getAuthenticatedContext(c);
    isAdmin =
      authCtx?.user.role === "admin" || authCtx?.user.role === "super_admin";
    if (!isAdmin) {
      return jsonError(
        c,
        "FORBIDDEN",
        "Admin authentication is required to preview draft content.",
        403,
      );
    }
  } else {
    const cached = await readBootstrapCache();
    if (cached) return cached;
  }

  const { prisma } = resolvePrismaContext(c.env);
  if (!prisma) {
    return jsonError(
      c,
      "DATABASE_NOT_CONFIGURED",
      "Consultancy service is temporarily unavailable.",
      503,
    );
  }

  const bootstrap = await getPublishedBootstrapData(prisma, {
    previewDraft,
    isAdmin,
  });

  if (!previewDraft) {
    const payload = JSON.stringify({
      success: true,
      data: bootstrap,
    });
    await writeBootstrapCache(payload);
    return new Response(payload, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  return jsonSuccess(c, bootstrap);
});

consultancyPublicRoutes.get("/match-preview", async (c) => {
  const { prisma } = resolvePrismaContext(c.env);
  if (!prisma) {
    return jsonError(
      c,
      "DATABASE_NOT_CONFIGURED",
      "Match preview is temporarily unavailable.",
      503,
    );
  }

  const categoryIdsRaw = c.req.query("categoryIds") ?? "";
  const categoryNamesRaw = c.req.query("categoryNames") ?? "";
  const city = c.req.query("city") ?? "";

  const result = await getMaskedMatchPreview(prisma, {
    categoryIds: categoryIdsRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    categoryNames: categoryNamesRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    city,
  });

  return jsonSuccess(c, result);
});

consultancyPublicRoutes.post("/leads", async (c) => {
  const ip = getClientIp(c);
  const rate = checkRateLimit(`consultancy-v2-lead:${ip}`, {
    limit: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return jsonError(
      c,
      "RATE_LIMITED",
      "Too many consultancy requests. Please wait a few minutes.",
      429,
    );
  }

  const body = await c.req.json().catch(() => null);
  const parsed = studioLeadCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Please complete required fields.",
      400,
    );
  }

  if ((parsed.data.website ?? "").trim().length > 0) {
    return jsonError(
      c,
      "SPAM_DETECTED",
      "Submission rejected by spam filter.",
      400,
    );
  }

  const { prisma } = resolvePrismaContext(c.env);
  if (!prisma) {
    return jsonError(
      c,
      "DATABASE_NOT_CONFIGURED",
      "Lead service is temporarily unavailable.",
      503,
    );
  }

  const authCtx = await getAuthenticatedContext(c);
  const created = await createConsultancyLead(
    prisma,
    parsed.data,
    authCtx?.user.id ?? null,
  );

  await recordAnalyticsEvent(
    prisma,
    {
      eventName: "consultancy_lead_submitted",
      city: parsed.data.city || undefined,
      metadataJson: {
        sourceTrack: parsed.data.sourceTrack,
        selectedCount: created.selections.length,
      },
    },
    authCtx?.user.id ?? null,
  );

  if (c.env.ADMIN_ALERT_EMAIL) {
    await sendTransactionalEmail(c.env, {
      to: c.env.ADMIN_ALERT_EMAIL,
      subject: `[Consultancy Lead ${created.referenceCode}] ${created.name}`,
      html: `<p>New consultancy lead from <strong>${escapeHtml(created.name)}</strong> (${escapeHtml(created.phone)}) — Services: ${escapeHtml(created.selections.map((s) => s.categoryName).join(", "))}.</p>`,
    });
  }

  return jsonSuccess(c, created, { status: 201 });
});

consultancyPublicRoutes.get("/navigator", async (c) => {
  const sessionToken = c.req.query("sessionToken")?.trim();
  const { prisma } = resolvePrismaContext(c.env);
  if (!prisma) {
    return jsonError(c, "DATABASE_NOT_CONFIGURED", "Service unavailable.", 503);
  }

  const authCtx = await getAuthenticatedContext(c);
  const row = authCtx?.user.id
    ? await prisma.businessAssessment.findFirst({
        where: { userId: authCtx.user.id },
        orderBy: { updatedAt: "desc" },
      })
    : sessionToken
      ? await prisma.businessAssessment.findUnique({
          where: { sessionToken },
        })
      : null;

  return jsonSuccess(c, { assessment: row });
});

consultancyPublicRoutes.post("/navigator", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = businessAssessmentUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid business assessment input.",
      400,
    );
  }

  const { prisma } = resolvePrismaContext(c.env);
  if (!prisma) {
    return jsonError(c, "DATABASE_NOT_CONFIGURED", "Service unavailable.", 503);
  }

  const authCtx = await getAuthenticatedContext(c);
  const saved = await upsertBusinessAssessment(
    prisma,
    parsed.data,
    authCtx?.user.id ?? null,
  );

  await recordAnalyticsEvent(
    prisma,
    {
      eventName: parsed.data.complete
        ? "business_navigator_completed"
        : "business_navigator_started",
      sessionHash: saved.sessionToken ?? undefined,
    },
    authCtx?.user.id ?? null,
  );

  return jsonSuccess(c, { assessment: saved });
});

consultancyPublicRoutes.post("/events", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = analyticsTrackSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid analytics event.", 400);
  }

  const { prisma } = resolvePrismaContext(c.env);
  if (!prisma) {
    return jsonSuccess(c, { tracked: false });
  }

  const authCtx = await getAuthenticatedContext(c);
  await recordAnalyticsEvent(prisma, parsed.data, authCtx?.user.id ?? null);
  return jsonSuccess(c, { tracked: true });
});

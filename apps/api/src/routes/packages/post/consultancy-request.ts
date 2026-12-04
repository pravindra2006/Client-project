import { Hono } from "hono";
import { consultancyRequestSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import type { Prisma } from "../../../generated/prisma/client";
import {
  escapeHtml,
  getClientIp,
  jsonError,
  jsonSuccess,
  resolvePrismaContext,
  sendTransactionalEmail,
} from "../../../lib/http";
import { checkRateLimit } from "../../../lib/security";

export const packagesPostConsultancyRequestRoutes = new Hono<{
  Bindings: WorkerBindings;
}>();

packagesPostConsultancyRequestRoutes.post("/consultancy-request", async (c) => {
  const ip = getClientIp(c);
  const rate = checkRateLimit(`consultancy-req:${ip}`, {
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

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return jsonError(c, "INVALID_JSON", "Malformed JSON request body.", 400);
  }

  const parsed = consultancyRequestSchema.safeParse(body);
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
      "Consultancy request service is temporarily unavailable.",
      503,
    );
  }

  const formattedAnswers = parsed.data.answers
    .map((a) => {
      if (Array.isArray(a.value)) {
        return a.value.length > 0 ? `${a.label}: ${a.value.join(", ")}` : null;
      }
      if (typeof a.value === "boolean") {
        return a.value ? `${a.label}: Yes` : null;
      }
      return a.value.trim() ? `${a.label}: ${a.value.trim()}` : null;
    })
    .filter((line): line is string => Boolean(line));

  const combinedMessage = [
    ...formattedAnswers,
    parsed.data.notes.trim() ? `Notes: ${parsed.data.notes.trim()}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const created = await prisma.enquiry.create({
    data: {
      name: parsed.data.name,
      companyName:
        parsed.data.companyName.trim() || `${parsed.data.name} (Consultancy)`,
      businessType: parsed.data.businessType.trim() || "Consultancy Request",
      email: parsed.data.email?.trim() || "consultancy-lead@noemail.local",
      phone: parsed.data.phone.trim(),
      whatsapp: parsed.data.phone.trim(),
      city: parsed.data.city.trim() || null,
      productsJson: parsed.data.answers as unknown as Prisma.InputJsonValue,
      quantityReq: `${parsed.data.answers.length} selections`,
      message: combinedMessage || null,
      sourcePage: "/consultancy",
      status: "new",
    },
  });

  const referenceCode = `DPH-C-${created.id.slice(0, 6).toUpperCase()}`;

  if (c.env.ADMIN_ALERT_EMAIL) {
    await sendTransactionalEmail(c.env, {
      to: c.env.ADMIN_ALERT_EMAIL,
      subject: `[Consultancy Lead ${referenceCode}] ${parsed.data.name}`,
      html: `<p>New consultancy request from <strong>${escapeHtml(parsed.data.name)}</strong> (${escapeHtml(parsed.data.phone)}).</p><pre>${escapeHtml(combinedMessage)}</pre>`,
    });
  }

  return jsonSuccess(
    c,
    {
      id: created.id,
      referenceCode,
      createdAt: created.createdAt.toISOString(),
    },
    { status: 201 },
  );
});

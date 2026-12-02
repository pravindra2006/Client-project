import { Hono } from "hono";
import { enquiryFormSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import type { Prisma } from "../../../generated/prisma/client";
import { getDbClientFromEnv } from "../../../lib/auth";
import {
  escapeHtml,
  getClientIp,
  jsonError,
  jsonSuccess,
  sendTransactionalEmail,
} from "../../../lib/http";
import { checkRateLimit } from "../../../lib/security";

export const enquiriesPostCreateRoutes = new Hono<{
  Bindings: WorkerBindings;
}>();

enquiriesPostCreateRoutes.post("/", async (c) => {
  const ip = getClientIp(c);

  const rate = checkRateLimit(`enquiry:${ip}`, {
    limit: 5,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return jsonError(
      c,
      "RATE_LIMITED",
      "Too many enquiry submissions. Please wait a few minutes.",
      429,
    );
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return jsonError(c, "INVALID_JSON", "Malformed JSON request body.", 400);
  }

  const parsed = enquiryFormSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid enquiry details.",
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

  const prisma = getDbClientFromEnv(c.env);
  if (!prisma) {
    console.error("[Enquiries] Missing DATABASE_URL.");
    return jsonError(
      c,
      "DATABASE_NOT_CONFIGURED",
      "We are temporarily unable to receive online enquiries. Please contact us on WhatsApp or phone.",
      503,
    );
  }

  const created = await prisma.enquiry.create({
    data: {
      name: parsed.data.name,
      companyName: parsed.data.companyName,
      businessType: parsed.data.businessType,
      email: parsed.data.email,
      phone: parsed.data.phone,
      whatsapp: parsed.data.whatsapp || null,
      city: parsed.data.city || null,
      productsJson: (parsed.data.products ??
        []) as unknown as Prisma.InputJsonValue,
      quantityReq: parsed.data.quantityReq || null,
      message: parsed.data.message || null,
      sourcePage: parsed.data.sourcePage ?? "/enquiry",
      status: "new",
    },
  });

  const referenceCode = `DPH-${created.id.slice(0, 8).toUpperCase()}`;

  if (c.env.ADMIN_ALERT_EMAIL) {
    await sendTransactionalEmail(c.env, {
      to: c.env.ADMIN_ALERT_EMAIL,
      subject: `[B2B Enquiry ${referenceCode}] ${parsed.data.companyName}`,
      html: `<p>New B2B quotation enquiry from <strong>${escapeHtml(parsed.data.name)}</strong> (${escapeHtml(parsed.data.companyName)}) — ${escapeHtml(parsed.data.phone)} / ${escapeHtml(parsed.data.email)}.</p>`,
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

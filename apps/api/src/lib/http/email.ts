import type { WorkerBindings } from "../../env";

const DEFAULT_FROM_NAME = "Devashish Perfumery House";
const DEFAULT_FROM_EMAIL = "noreply@devashishperfumeryhouse.com";

export function escapeHtml(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseSender(rawFrom: string | undefined): {
  name: string;
  email: string;
} {
  const trimmed = rawFrom?.trim();
  if (!trimmed) {
    return { name: DEFAULT_FROM_NAME, email: DEFAULT_FROM_EMAIL };
  }
  const match = trimmed.match(/^(.+?)\s*<([^>]+)>$/);
  if (match?.[1] && match[2]) {
    return {
      name: match[1].trim().replace(/^["']|["']$/g, "") || DEFAULT_FROM_NAME,
      email: match[2].trim(),
    };
  }
  return { name: DEFAULT_FROM_NAME, email: trimmed };
}

async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) {
      return { ok: false, error: text || `HTTP ${res.status}` };
    }
    return { ok: true, text };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Email dispatch failed",
    };
  }
}

export async function sendTransactionalEmail(
  env: WorkerBindings,
  input: { to: string; subject: string; html: string },
): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const recipient = input.to?.trim();
  if (!recipient) {
    return { sent: false, skipped: true };
  }

  // 1. Google Apps Script Web App relay (sends directly from Gmail, no domain DNS required)
  const gmailWebhookUrl = env.GMAIL_WEBHOOK_URL?.trim();
  if (gmailWebhookUrl) {
    const res = await postJson(
      gmailWebhookUrl,
      {},
      {
        secret: env.GMAIL_WEBHOOK_SECRET?.trim() || undefined,
        to: recipient,
        subject: input.subject,
        html: input.html,
      },
    );
    if (!res.ok) {
      return { sent: false, error: res.error };
    }
    try {
      const parsed = JSON.parse(res.text) as { ok?: boolean; error?: string };
      if (parsed.ok === false) {
        return {
          sent: false,
          error: parsed.error || "Gmail relay rejected request",
        };
      }
    } catch {
      // Non-JSON 2xx response is treated as accepted.
    }
    return { sent: true };
  }

  // 2. Brevo transactional API (300/day free, single-sender Gmail verification, no domain DNS required)
  const brevoKey = env.BREVO_API_KEY?.trim();
  if (brevoKey) {
    const senderRaw =
      env.EMAIL_FROM?.trim() || env.ADMIN_ALERT_EMAIL?.trim() || "";
    if (!senderRaw) {
      return {
        sent: false,
        skipped: true,
        error: "EMAIL_FROM missing for Brevo sender.",
      };
    }
    const sender = parseSender(senderRaw);
    const res = await postJson(
      "https://api.brevo.com/v3/smtp/email",
      { "api-key": brevoKey, Accept: "application/json" },
      {
        sender,
        to: [{ email: recipient }],
        subject: input.subject,
        htmlContent: input.html,
      },
    );
    return res.ok ? { sent: true } : { sent: false, error: res.error };
  }

  // 3. Resend transactional API (requires a DNS-verified domain in Resend)
  const resendKey = env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const from =
      env.EMAIL_FROM?.trim() || `${DEFAULT_FROM_NAME} <${DEFAULT_FROM_EMAIL}>`;
    const res = await postJson(
      "https://api.resend.com/emails",
      { Authorization: `Bearer ${resendKey}` },
      {
        from,
        to: [recipient],
        subject: input.subject,
        html: input.html,
      },
    );
    return res.ok ? { sent: true } : { sent: false, error: res.error };
  }

  return { sent: false, skipped: true };
}

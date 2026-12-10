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

export function getAppBaseUrl(env: Pick<WorkerBindings, "APP_URL">): string {
  return (env.APP_URL || "https://devashish-web.pages.dev").replace(/\/$/, "");
}

export const EMAIL_ICONS = {
  brandCrest: `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#f5f0e6" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M12 2.5C9.5 6.4 7 9.4 7 13a5 5 0 0 0 10 0c0-3.6-2.5-6.6-5-10.5Z"/><path d="M10 14.5a2.2 2.2 0 0 0 4 0" stroke="#d6b47c"/></svg>`,
  ticket: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8c6d3f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>`,
  checkCircle: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#166534" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>`,
  sparkle: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1e3a5f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/></svg>`,
  arrowRight: `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-left:6px"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`,
} as const;

export function emailCtaButton(href: string, label: string): string {
  const safeHref = escapeHtml(href);
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 14px 0">
      <tr>
        <td align="center" bgcolor="#1e3a5f" style="background-color:#1e3a5f;border-radius:8px">
          <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-family:'Plus Jakarta Sans',Arial,Helvetica,sans-serif;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;letter-spacing:0.2px;border-radius:8px;border:1px solid #162c49">
            <span style="vertical-align:middle">${escapeHtml(label)}</span>${EMAIL_ICONS.arrowRight}
          </a>
        </td>
      </tr>
    </table>
    <p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:#475569">
      Or open this link in your browser: <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="color:#1e3a5f;text-decoration:underline;word-break:break-all">${safeHref}</a>
    </p>
  `;
}

export function renderDetailRows(
  rows: Array<{ label: string; value: string }>,
): string {
  if (rows.length === 0) return "";
  const items = rows
    .map(
      (row, idx) => `
      <tr>
        <td style="padding:10px 14px;font-size:13px;color:#475569;${idx > 0 ? "border-top:1px solid #e7e2d8;" : ""}">${escapeHtml(row.label)}</td>
        <td align="right" style="padding:10px 14px;font-size:13px;font-weight:600;color:#1e293b;${idx > 0 ? "border-top:1px solid #e7e2d8;" : ""}">${escapeHtml(row.value)}</td>
      </tr>`,
    )
    .join("");
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0;background-color:#faf6ef;border:1px solid #e7e2d8;border-radius:10px;border-collapse:separate">
      ${items}
    </table>
  `;
}

export function renderBrandedEmail(options: {
  preheader: string;
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  appUrl?: string;
}): string {
  const siteUrl = (options.appUrl || "https://devashish-web.pages.dev").replace(
    /\/$/,
    "",
  );
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(options.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#fdfcf9;color:#1e293b;font-family:'Plus Jakarta Sans',Arial,Helvetica,sans-serif;-webkit-font-smoothing:antialiased">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(options.preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#fdfcf9" style="background-color:#fdfcf9;padding:32px 16px">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;background-color:#ffffff;border:1px solid #e7e2d8;border-radius:14px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,0.06)">
          <tr>
            <td bgcolor="#1e3a5f" style="background:linear-gradient(135deg,#0f2440 0%,#1e3a5f 100%);background-color:#1e3a5f;padding:24px 28px;border-bottom:3px solid #8c6d3f">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="42" valign="middle">
                    <div style="width:38px;height:38px;border-radius:10px;background-color:rgba(245,240,230,0.12);border:1px solid rgba(214,180,124,0.45);padding:6px;box-sizing:border-box">
                      ${EMAIL_ICONS.brandCrest}
                    </div>
                  </td>
                  <td style="padding-left:12px" valign="middle">
                    <div style="font-family:Georgia,'Times New Roman',Times,serif;font-size:18px;font-weight:700;color:#ffffff;letter-spacing:0.3px">Devashish Perfumery House</div>
                    <div style="font-size:11px;font-weight:600;color:#e7d9bf;letter-spacing:1.4px;text-transform:uppercase;margin-top:2px">B2B Fragrance &amp; Agarbatti Consultancy</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 28px 24px 28px;color:#1e293b;font-size:15px;line-height:1.65">
              <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#8c6d3f">${escapeHtml(options.eyebrow)}</p>
              <h1 style="margin:0 0 18px 0;font-family:Georgia,'Times New Roman',Times,serif;font-size:26px;line-height:1.25;font-weight:700;color:#0f2440">${escapeHtml(options.heading)}</h1>
              ${options.bodyHtml}
            </td>
          </tr>
          <tr>
            <td bgcolor="#faf6ef" style="background-color:#faf6ef;padding:18px 28px;border-top:1px solid #e7e2d8">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-size:12px;line-height:1.6;color:#475569">
                    <strong style="color:#1e293b">Devashish Perfumery House</strong><br />
                    Industrial Fragrance Manufacturing &amp; Agarbatti Business Consultancy
                  </td>
                  <td align="right" valign="middle" style="font-size:12px">
                    <a href="${escapeHtml(siteUrl)}" target="_blank" rel="noopener noreferrer" style="color:#8c6d3f;font-weight:600;text-decoration:none">Visit Portal</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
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

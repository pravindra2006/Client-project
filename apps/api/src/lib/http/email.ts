import type { WorkerBindings } from "../../env";

export function escapeHtml(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendTransactionalEmail(
  env: WorkerBindings,
  input: { to: string; subject: string; html: string },
): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  if (!env.RESEND_API_KEY || !input.to) {
    return { sent: false, skipped: true };
  }

  const from =
    env.EMAIL_FROM ??
    "Devashish Perfumery House <noreply@devashishperfumeryhouse.com>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
      }),
    });

    if (!res.ok) {
      return { sent: false, error: await res.text() };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Email dispatch failed",
    };
  }
}

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import type { DbClient } from "../../db/prisma";
import type { WorkerBindings } from "../../env";
import {
  emailCtaButton,
  escapeHtml,
  getAppBaseUrl,
  renderBrandedEmail,
  sendTransactionalEmail,
} from "../http/email";

const LOCAL_URL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/;

/** True only when every configured URL points at localhost (local dev/tests). */
export function isLocalEnvironment(env: WorkerBindings): boolean {
  const urls = [env.BETTER_AUTH_URL, env.API_URL, env.APP_URL].filter(
    (v): v is string => Boolean(v?.trim()),
  );
  return urls.every((u) => LOCAL_URL.test(u));
}

const DEV_ONLY_SECRET = "dev-only-placeholder-secret-change-in-prod-32c";

/**
 * Returns the session signing secret. Fails closed: outside local development
 * a missing or short secret is a configuration error, never a silent fallback.
 */
export function getAuthSecret(env: WorkerBindings): string {
  const secret = env.BETTER_AUTH_SECRET?.trim();
  if (secret && secret.length >= 32) return secret;
  if (isLocalEnvironment(env)) return secret || DEV_ONLY_SECRET;
  throw new Error(
    "BETTER_AUTH_SECRET is missing or shorter than 32 characters. Set it with `wrangler secret put BETTER_AUTH_SECRET`.",
  );
}

/**
 * Google sign-in is optional: the provider is only registered when both OAuth
 * credentials are present, so local/preview environments keep working without
 * them.
 */
export function isGoogleAuthEnabled(env: WorkerBindings): boolean {
  return Boolean(
    env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim(),
  );
}

function socialProviders(env: WorkerBindings) {
  if (!isGoogleAuthEnabled(env)) return {};
  return {
    google: {
      clientId: env.GOOGLE_CLIENT_ID!.trim(),
      clientSecret: env.GOOGLE_CLIENT_SECRET!.trim(),
    },
  };
}

// Reuse one Better Auth instance per Prisma client (i.e. per D1 binding and
// isolate). Worker env/secrets are fixed for the life of an isolate.
const authInstances = new WeakMap<DbClient, ReturnType<typeof buildAuth>>();

/**
 * Returns the Better Auth instance bound to Cloudflare D1 Prisma and Worker secrets.
 */
export function createAuth(prisma: DbClient, env: WorkerBindings) {
  let instance = authInstances.get(prisma);
  if (!instance) {
    instance = buildAuth(prisma, env);
    authInstances.set(prisma, instance);
  }
  return instance;
}

function buildAuth(prisma: DbClient, env: WorkerBindings) {
  const secret = getAuthSecret(env);
  const baseURL = env.BETTER_AUTH_URL || env.API_URL || "http://localhost:8787";
  const appUrl = env.APP_URL || "http://localhost:5173";
  const trustedOrigins = Array.from(
    new Set(
      [
        appUrl,
        baseURL,
        env.API_URL,
        "https://devashish-web.pages.dev",
        "https://devashish-api.devashish-api.workers.dev",
        ...(isLocalEnvironment(env)
          ? ["http://localhost:5173", "http://localhost:8787"]
          : []),
      ].filter((v): v is string => Boolean(v)),
    ),
  );

  return betterAuth({
    secret,
    baseURL,
    trustedOrigins,
    database: prismaAdapter(prisma, {
      provider: "sqlite",
    }),
    emailAndPassword: {
      enabled: true,
      // Email verification is not required at sign-up (transactional email is
      // optional in this deployment). Account linking below therefore refuses
      // to merge a Google identity into an unverified password account.
      requireEmailVerification: false,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        const result = await sendTransactionalEmail(env, {
          to: user.email,
          subject: "Reset your password — Devashish Perfumery House",
          html: renderBrandedEmail({
            preheader: "Use this link within 1 hour to choose a new password.",
            eyebrow: "Account Security",
            heading: "Reset your password",
            appUrl: getAppBaseUrl(env),
            bodyHtml: `
              <p style="margin:0 0 14px 0">Dear ${escapeHtml(user.name || "Partner")},</p>
              <p style="margin:0 0 16px 0;color:#475569">We received a request to reset the password for your account. This link expires in 1 hour. If you did not request it, you can ignore this email.</p>
              ${emailCtaButton(url, "Choose a new password")}
            `,
          }),
        });
        if (!result.sent) {
          console.error("[Auth] Password reset email could not be sent", {
            userId: user.id,
          });
        }
      },
    },
    session: {
      // Avoids a database read for the session on every request; role and
      // status are still re-read from the database by the API guards.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    socialProviders: socialProviders(env),
    account: {
      // Google emails are verified by Google, but the *local* password account
      // may have been registered by someone else (account pre-hijacking), so it
      // is only linked when its own email has been verified.
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
        requireLocalEmailVerified: true,
      },
    },
    advanced: {
      database: {
        generateId: "uuid",
      },
    },
    user: {
      additionalFields: {
        phone: {
          type: "string",
          required: false,
        },
        companyName: {
          type: "string",
          required: false,
        },
        role: {
          type: "string",
          required: false,
          defaultValue: "student",
          input: false, // Prevents client privilege escalation on signup
        },
        status: {
          type: "string",
          required: false,
          defaultValue: "active",
          input: false,
        },
      },
    },
  });
}

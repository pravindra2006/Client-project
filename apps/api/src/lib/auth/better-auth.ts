import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import type { DbClient } from "../../db/prisma";
import type { WorkerBindings } from "../../env";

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

/**
 * Creates a per-request Better Auth instance bound to Cloudflare D1 Prisma and Worker secrets.
 */
export function createAuth(prisma: DbClient, env: WorkerBindings) {
  const secret =
    env.BETTER_AUTH_SECRET || "dev-only-placeholder-secret-change-in-prod-32c";
  const baseURL = env.BETTER_AUTH_URL || env.API_URL || "http://localhost:8787";
  const appUrl = env.APP_URL || "http://localhost:5173";
  const trustedOrigins = Array.from(
    new Set(
      [
        appUrl,
        baseURL,
        env.API_URL,
        "https://devashish-web.pages.dev",
        "https://*.devashish-web.pages.dev",
        "https://devashish-api.devashish-api.workers.dev",
        "http://localhost:5173",
        "http://localhost:8787",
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
      requireEmailVerification: false,
    },
    socialProviders: socialProviders(env),
    account: {
      // Google emails are verified by Google, so linking a Google identity to an
      // existing email/password account with the same verified email is safe.
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
        requireLocalEmailVerified: false,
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

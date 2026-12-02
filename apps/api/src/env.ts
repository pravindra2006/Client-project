import type { D1Database, R2Bucket } from "@cloudflare/workers-types";

export interface WorkerBindings {
  ASSETS?: {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  };
  DB?: D1Database;
  DATABASE_URL?: string;
  LOCAL_PREVIEW_MODE?: string;
  PREVIEW_ADMIN_EMAIL?: string;
  PREVIEW_ADMIN_PASSWORD?: string;
  R2_PRIVATE?: R2Bucket;
  R2_PUBLIC?: R2Bucket;
  APP_URL?: string;
  API_URL?: string;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  R2_SIGNING_SECRET?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  RESEND_API_KEY?: string;
  ADMIN_ALERT_EMAIL?: string;
  EMAIL_FROM?: string;
}

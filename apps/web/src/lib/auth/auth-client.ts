import { createAuthClient } from "better-auth/react";
import { getApiBaseUrl } from "../api";

const base = getApiBaseUrl();
const origin =
  typeof window !== "undefined"
    ? window.location.origin
    : "http://localhost:5173";

export const authClient = createAuthClient({
  baseURL: base ? `${base}/api/auth` : `${origin}/api/auth`,
  fetchOptions: {
    credentials: "include",
  },
});

import { ApiClientError } from "../api";

/** Returns a safe, user-friendly error message without exposing internal diagnostics. */
export function getFriendlyErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (err instanceof ApiClientError) {
    if (err.status >= 500) {
      return "Our server had trouble processing that request. Please try again shortly.";
    }
    return err.message || fallback;
  }
  if (err instanceof Error && err.message) {
    const lower = err.message.toLowerCase();
    if (
      lower.includes("failed to fetch") ||
      lower.includes("networkerror") ||
      lower.includes("load failed")
    ) {
      return "Unable to connect right now. Please check your internet connection.";
    }
  }
  return fallback;
}

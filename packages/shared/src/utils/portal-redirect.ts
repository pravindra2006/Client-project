/**
 * Edge redirect for protected SPA routes when the visitor has no session
 * cookie at all, so logged-out users go straight to the login page instead of
 * seeing a loading skeleton that is then replaced (layout shift).
 *
 * This is a UX optimisation only; authorisation is always enforced by the API.
 */
const SESSION_COOKIE = /(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=/;
const PREVIEW_COOKIE = /(?:^|;\s*)dph_preview_admin=/;

export function loginRedirectFor(
  pathname: string,
  cookieHeader: string | null,
): string | null {
  const cookies = cookieHeader ?? "";
  if (SESSION_COOKIE.test(cookies) || PREVIEW_COOKIE.test(cookies)) return null;
  const next = encodeURIComponent(pathname);
  if (
    pathname === "/consultancy/dashboard" ||
    pathname.startsWith("/consultancy/dashboard/")
  ) {
    return `/consultancy/login?next=${next}`;
  }
  if (
    (pathname === "/admin" || pathname.startsWith("/admin/")) &&
    pathname !== "/admin/login"
  ) {
    return `/admin/login?next=${next}`;
  }
  return null;
}

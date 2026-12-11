import * as React from "react";

const BRAND = "Devashish Perfumery House";

/**
 * Titles for client-side navigation. The first page load already receives the
 * server-rendered title (Worker / Pages middleware); this keeps the tab title
 * correct as the user moves around the SPA. Keep in sync with
 * apps/api/src/lib/seo/page-meta.ts.
 */
const ROUTE_TITLES: Array<[RegExp, string]> = [
  [/^\/$/, `${BRAND} — Industrial Fragrance Manufacturer, Indore`],
  [/^\/products$/, `Industrial Fragrance Rate List | ${BRAND}`],
  [/^\/about$/, `About Us | ${BRAND}`],
  [/^\/industries$/, `Industries We Serve | ${BRAND}`],
  [/^\/manufacturing$/, `Manufacturing & Quality Control | ${BRAND}`],
  [/^\/gallery$/, `Factory & Product Gallery | ${BRAND}`],
  [/^\/contact$/, `Contact Us | ${BRAND}`],
  [/^\/enquiry$/, `Request a Bulk Quotation | ${BRAND}`],
  [/^\/consultancy$/, `Vendor Directory & Consultancy | ${BRAND}`],
  [/^\/consultancy\/packages$/, `Vendor Directory Plans | ${BRAND}`],
  [/^\/consultancy\/dashboard/, `Subscriber Portal | ${BRAND}`],
  [/^\/admin/, `Admin | ${BRAND}`],
  [/(^|\/)login$/, `Sign In | ${BRAND}`],
  [/(^|\/)register$/, `Create Account | ${BRAND}`],
  [/(^|\/)(forgot|reset)-password$/, `Reset Password | ${BRAND}`],
];

export function titleForPath(pathname: string): string | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  for (const [pattern, title] of ROUTE_TITLES) {
    if (pattern.test(path)) return title;
  }
  return null;
}

/** Sets document.title while mounted (null/undefined leaves it unchanged). */
export function useDocumentTitle(title: string | null | undefined): void {
  React.useEffect(() => {
    if (title) document.title = title;
  }, [title]);
}

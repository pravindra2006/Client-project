import type { NavigationItemDto } from "@devashish/shared";
import { apiFetch } from "@/lib/api";
import type { MainShellData } from "@/lib/state";

function makeNav(
  vertical: "main" | "consultancy",
  items: ReadonlyArray<{ label: string; href: string }>,
): NavigationItemDto[] {
  return items.map((item, idx) => ({
    id: `fallback-${vertical}-${idx + 1}`,
    vertical,
    parentId: null,
    label: item.label,
    href: item.href,
    sortOrder: idx + 1,
    isVisible: true,
    openInNewTab: false,
  }));
}

export const DEFAULT_MAIN_NAV: NavigationItemDto[] = makeNav("main", [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Rate List", href: "/products" },
  { label: "Manufacturing", href: "/manufacturing" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact", href: "/contact" },
]);

export const DEFAULT_CONSULTANCY_NAV: NavigationItemDto[] = makeNav(
  "consultancy",
  [
    { label: "Consultancy Home", href: "/consultancy" },
    { label: "Packages", href: "/consultancy/packages" },
    { label: "Partner Portal", href: "/consultancy/dashboard" },
    { label: "B2B Manufacturing", href: "/" },
  ],
);

export async function fetchCmsShell(): Promise<MainShellData> {
  const { data } = await apiFetch<MainShellData>("/api/cms/shell");
  return data;
}

/**
 * Fetches `/api/cms/shell` with brief exponential backoff so a transient Worker
 * cold-start or network error never leaves navigation or identity empty.
 */
export async function fetchCmsShellWithRetry(
  retries = 2,
): Promise<MainShellData> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fetchCmsShell();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

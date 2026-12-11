export const DEFAULT_HERO_TRUST_STRIP: readonly string[] = [
  "Trusted Fragrance House Since 2002",
  "107+ Industrial & Fine Aroma Formulations",
  "Batch-Consistent Oils for Agarbatti & Soaps",
  "5 Kg MOQ • Pan-India Bulk Dispatch",
];

export function readSectionString(
  content: Record<string, unknown>,
  key: string,
): string | undefined {
  const val = content[key];
  return typeof val === "string" && val.trim() ? val : undefined;
}

export function readSectionArray(
  content: Record<string, unknown>,
  key: string,
): unknown[] {
  const val = content[key];
  return Array.isArray(val) ? val : [];
}

/**
 * Resolves the hero trust strip items from CMS `contentJson.trust_strip`.
 * Falls back to `DEFAULT_HERO_TRUST_STRIP` only when `trust_strip` has never
 * been configured, so an admin saving an empty list hides the strip.
 */
export function resolveHeroTrustStrip(
  content: Record<string, unknown>,
): string[] {
  const raw = content.trust_strip;
  if (!Array.isArray(raw)) return [...DEFAULT_HERO_TRUST_STRIP];
  return raw
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

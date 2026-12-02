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

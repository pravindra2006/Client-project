export function toSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatInr(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || amount === "") return "—";
  const num = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(num)) return "—";
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

export function computeGstPrices(
  exclPrice: number | string | null | undefined,
  gstRate = 0.18,
): { exclGst: number; inclGst: number } | null {
  if (exclPrice === null || exclPrice === undefined || exclPrice === "") {
    return null;
  }
  const num = typeof exclPrice === "string" ? Number(exclPrice) : exclPrice;
  if (!Number.isFinite(num) || num <= 0) return null;
  return {
    exclGst: Math.round(num),
    inclGst: Math.round(num * (1 + gstRate)),
  };
}

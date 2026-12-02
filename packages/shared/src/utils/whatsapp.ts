import type { WhatsAppProductContext } from "../types";

export function buildWhatsAppLink(
  rawPhone: string | null | undefined,
  options?: {
    product?: WhatsAppProductContext;
    items?: WhatsAppProductContext[];
    customMessage?: string;
    skipDefaultGreeting?: boolean;
  },
): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 10) return null;

  const lines: string[] = options?.skipDefaultGreeting
    ? []
    : ["Hello Devashish Perfumery House, I would like a B2B bulk quotation."];

  if (options?.product) {
    lines.push(
      `Product: ${options.product.name}`,
      `SKU: ${options.product.sku}`,
    );
    if (options.product.moq) lines.push(`MOQ: ${options.product.moq}`);
    if (options.product.quantity) {
      lines.push(`Required Qty: ${options.product.quantity}`);
    }
  } else if (options?.items && options.items.length > 0) {
    lines.push("Selected Products:");
    options.items.forEach((item, index) => {
      const qtyPart = item.quantity ? ` | Qty: ${item.quantity}` : "";
      const moqPart = item.moq ? ` | MOQ: ${item.moq}` : "";
      lines.push(
        `${index + 1}. ${item.name} (SKU: ${item.sku}${moqPart}${qtyPart})`,
      );
    });
  } else if (options?.customMessage) {
    lines.push(options.customMessage);
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

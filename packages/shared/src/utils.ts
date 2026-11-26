export interface WhatsAppProductContext {
  name: string;
  sku: string;
  moq?: string | null;
  quantity?: string | null;
}

export function buildWhatsAppLink(
  rawPhone: string | null | undefined,
  options?: {
    product?: WhatsAppProductContext;
    items?: WhatsAppProductContext[];
    customMessage?: string;
  },
): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 10) return null;

  const lines: string[] = [
    "Hello Devashish Perfumery House, I would like a B2B bulk quotation.",
  ];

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

export function toCsv(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): string {
  const escapeCell = (val: string | number | boolean | null | undefined) => {
    const str = val === null || val === undefined ? "" : String(val);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.map(escapeCell).join(",")];
  for (const row of rows) {
    lines.push(row.map(escapeCell).join(","));
  }
  return lines.join("\n");
}

export function parseCsvRecords(
  csvText: string,
): Array<Record<string, string>> {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i]!;
    const nextChar = csvText[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (char === "\r" && nextChar === "\n") {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
      i++;
    } else if (char === "\n" || char === "\r") {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
    } else {
      currentField += char;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  const nonEmptyRows = rows.filter((r) => r.some((cell) => cell.trim() !== ""));
  const headerRow = nonEmptyRows[0];
  if (!headerRow) return [];

  const headers = headerRow.map((h) => h.trim());
  return nonEmptyRows.slice(1).map((row) => {
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) record[h] = (row[idx] ?? "").trim();
    });
    return record;
  });
}

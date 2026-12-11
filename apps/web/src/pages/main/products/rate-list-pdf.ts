import type { CompanyIdentitySettings, ProductDto } from "@devashish/shared";
import { computeGstPrices } from "@/lib/utils";

export interface RateListRow {
  name: string;
  sku: string;
  group: string;
  family: string;
  excl: number | null;
  incl: number | null;
}

export function toRateListRow(p: ProductDto): RateListRow {
  const specs = (p.specificationsJson ?? {}) as Record<string, unknown>;
  const computed = computeGstPrices(p.priceInr);
  const excl =
    typeof specs.priceExclGst === "number"
      ? specs.priceExclGst
      : (computed?.exclGst ?? null);
  const incl =
    typeof specs.priceInclGst === "number"
      ? specs.priceInclGst
      : excl !== null
        ? (computeGstPrices(excl)?.inclGst ?? null)
        : null;
  const group =
    typeof specs.rateListCategory === "string"
      ? specs.rateListCategory
      : "Perfume";
  return {
    name: p.name,
    sku: p.sku,
    group,
    family: p.fragranceFamily ?? "",
    excl,
    incl,
  };
}

// jsPDF's built-in fonts have no ₹ glyph, so the PDF uses "Rs." instead.
function pdfInr(value: number | null): string {
  if (value === null) return "On Quote";
  return `Rs. ${Math.round(value).toLocaleString("en-IN")}.00`;
}

const CHARCOAL: [number, number, number] = [33, 31, 28];
const CHAMPAGNE: [number, number, number] = [166, 124, 62];
const MUTED: [number, number, number] = [110, 104, 96];

export async function downloadRateListPdf(
  products: ProductDto[],
  identity?: CompanyIdentitySettings | null,
): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 12;

  const brand = identity?.business_name ?? "Devashish Perfumery House";
  const phone = identity?.phone ?? "+91 75668 06680";
  const email = identity?.primary_email ?? "";
  const today = new Date().toLocaleDateString("en-IN", { dateStyle: "long" });

  // Header band
  doc.setFillColor(...CHARCOAL);
  doc.rect(0, 0, pageW, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text(brand, margin, 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(
    `Official Fragrance Rate List  |  Per Kg  |  MOQ 5 Kg (Advance Billing)`,
    margin,
    20,
  );
  doc.text(`Dated: ${today}`, pageW - margin, 13, { align: "right" });
  doc.text([phone, email].filter(Boolean).join("  |  "), pageW - margin, 20, {
    align: "right",
  });

  const rows = products.map(toRateListRow);

  autoTable(doc, {
    startY: 34,
    margin: { left: margin, right: margin, top: 16, bottom: 16 },
    head: [
      [
        "#",
        "Fragrance",
        "SKU",
        "Group / Family",
        "Excl. GST / Kg",
        "Incl. 18% GST",
      ],
    ],
    body: rows.map((r, i) => [
      String(i + 1),
      r.name,
      r.sku,
      [...new Set([r.group, r.family].filter(Boolean))].join(" / "),
      pdfInr(r.excl),
      pdfInr(r.incl),
    ]),
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: 2,
      textColor: CHARCOAL,
      lineColor: [225, 220, 212],
      lineWidth: 0.2,
      valign: "middle",
    },
    headStyles: {
      fillColor: CHAMPAGNE,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      halign: "left",
    },
    alternateRowStyles: { fillColor: [250, 247, 242] },
    columnStyles: {
      0: { cellWidth: 9, halign: "center", textColor: MUTED },
      1: { fontStyle: "bold" },
      2: { cellWidth: 24, font: "courier", fontSize: 8 },
      3: { cellWidth: 40 },
      4: { cellWidth: 28, halign: "right" },
      5: {
        cellWidth: 28,
        halign: "right",
        fontStyle: "bold",
        textColor: CHAMPAGNE,
      },
    },
    didParseCell: (data) => {
      if (data.section === "head" && data.column.index >= 4) {
        data.cell.styles.halign = "right";
      }
    },
    didDrawPage: () => {
      const page = doc.getCurrentPageInfo().pageNumber;
      doc.setFontSize(8);
      doc.setTextColor(...MUTED);
      doc.text(`${brand}  •  Rate List`, margin, pageH - 7);
      doc.text(`Page ${page}`, pageW - margin, pageH - 7, { align: "right" });
    },
  });

  // Terms & bank details after the table
  const lastY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 40;
  const terms = identity?.terms_conditions ?? [];
  const bankLines = [
    identity?.bank_account_name &&
      `Account Name: ${identity.bank_account_name}`,
    identity?.bank_name && `Bank: ${identity.bank_name}`,
    identity?.bank_account_number && `A/C No.: ${identity.bank_account_number}`,
    identity?.bank_ifsc && `IFSC: ${identity.bank_ifsc}`,
    identity?.upi_number &&
      `UPI: ${identity.upi_number}${identity.upi_apps ? ` (${identity.upi_apps})` : ""}`,
  ].filter(Boolean) as string[];

  if (terms.length || bankLines.length) {
    const blockH = 10 + Math.max(terms.length, bankLines.length) * 5;
    let y = lastY + 8;
    if (y + blockH > pageH - 16) {
      doc.addPage();
      y = 20;
    }
    const colW = (pageW - margin * 2 - 6) / 2;
    const sections: [string, string[], number][] = [
      ["Terms & Conditions", terms, margin],
      ["Bank Details", bankLines, margin + colW + 6],
    ];
    for (const [title, lines, x] of sections) {
      if (!lines.length) continue;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(...CHAMPAGNE);
      doc.text(title, x, y);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(...CHARCOAL);
      let ly = y + 6;
      for (const line of lines) {
        const wrapped = doc.splitTextToSize(
          title === "Terms & Conditions" ? `• ${line}` : line,
          colW,
        ) as string[];
        doc.text(wrapped, x, ly);
        ly += wrapped.length * 4.2 + 0.8;
      }
    }
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const slug = brand.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  doc.save(`${slug}-rate-list-${stamp}.pdf`);
}

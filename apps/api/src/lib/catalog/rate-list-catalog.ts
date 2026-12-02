import { toSlug, type ProductDto } from "@devashish/shared";
import {
  OFFICIAL_CATEGORIES,
  OFFICIAL_COMPANY_IDENTITY,
  OFFICIAL_RATE_ROWS,
} from "../../data/rate-list";

export { OFFICIAL_CATEGORIES, OFFICIAL_COMPANY_IDENTITY };

function inferIndustries(group: string, catId: string): string[] {
  if (group === "Attar Special") {
    return ["Agarbatti", "Dhoop", "Diffuser Oil"];
  }
  if (catId === "cat-1") return ["Agarbatti", "Dhoop"];
  if (catId === "cat-2") {
    return ["Agarbatti", "Dhoop", "Soap", "Room Freshener"];
  }
  if (catId === "cat-3") {
    return [
      "Soap",
      "Phenyl & Floor Cleaner",
      "Room Freshener",
      "Hand Sanitizer",
    ];
  }
  return ["Agarbatti", "Dhoop", "Soap", "Diffuser Oil"];
}

const PHOTO_BY_KEY: Record<string, string> = {
  "sandalwood.svg": "woody-oudh.webp",
  "oudh.svg": "amber-attar.webp",
  "floral.svg": "floral-bloom.webp",
  "jasmine.svg": "floral-bloom.webp",
  "citrus.svg": "citrus-spice.webp",
  "herbal.svg": "citrus-spice.webp",
  "aqua.svg": "fresh-pine.webp",
  "pine.svg": "fresh-pine.webp",
  "musk.svg": "amber-attar.webp",
  "vanilla.svg": "amber-attar.webp",
};

export const OFFICIAL_RATE_LIST_PRODUCTS: ProductDto[] = OFFICIAL_RATE_ROWS.map(
  ([name, exclGst, inclGst, group, family, img, catId, featured], idx) => {
    const num = String(idx + 1).padStart(3, "0");
    const prefix = group === "Attar Special" ? "DPH-AT" : "DPH-PF";
    const resolvedPhoto = PHOTO_BY_KEY[img] ?? "woody-oudh.webp";
    return {
      id: `prod-${num}`,
      categoryId: catId,
      name,
      slug: toSlug(name),
      sku: `${prefix}-${num}`,
      fragranceFamily: family,
      industries: inferIndustries(group, catId),
      shortDescription: `${group} compound formulated for industrial B2B manufacturing. Excl. GST ₹${exclGst.toLocaleString("en-IN")}/Kg • Incl. GST ₹${inclGst.toLocaleString("en-IN")}/Kg.`,
      description: `Official Devashish Perfumery House ${group} formulation (${name}). Supplied in advance against verified B2B order; rates shown per Kg excluding and including 18% GST.`,
      moq: "Minimum order quantity 5 Kg",
      packagingSizes: ["5 Kg Jerrycan", "25 Kg HDPE Drum", "200 Kg GI Barrel"],
      specificationsJson: {
        priceExclGst: exclGst,
        priceInclGst: inclGst,
        gstPercent: "18%",
        rateListCategory: group,
        paymentTerms: "Advance Payment Only (No Credit)",
      },
      imagesJson: [
        {
          url: `/images/products/${resolvedPhoto}`,
          alt: `${name} — ${group}`,
        },
      ],
      priceInr: exclGst,
      showPrice: true,
      isFeatured: Boolean(featured),
      status: "published",
    };
  },
);

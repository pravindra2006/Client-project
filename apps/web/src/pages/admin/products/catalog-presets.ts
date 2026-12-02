import type { ProductStatus } from "@devashish/shared";

export const FRAGRANCE_FAMILY_PRESETS = [
  "Woody & Sandal",
  "Floral",
  "Resinous & Oudh",
  "Fresh & Citrus",
  "Masala & Spice",
  "Herbal & Green",
  "Musk & Amber",
  "Fruity & Sweet",
];

export const INDUSTRY_PRESETS = [
  "Agarbatti",
  "Dhoop",
  "Soap",
  "Phenyl & Floor Cleaner",
  "Room Freshener",
  "Diffuser Oil",
  "Holi / Gulaal",
  "Hand Sanitizer",
];

export const MOQ_PRESETS = [
  "Minimum order quantity 5 Kg",
  "Minimum order quantity 10 Kg",
  "Minimum order quantity 25 Kg",
  "Minimum order quantity 50 Kg",
  "Minimum order quantity 200 Kg",
];

export const PRODUCT_STATUS_OPTIONS: Array<{
  value: ProductStatus;
  label: string;
}> = [
  { value: "published", label: "Live on Storefront" },
  { value: "draft", label: "Hidden Draft" },
  { value: "archived", label: "Archived" },
];

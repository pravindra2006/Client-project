export interface SectionDisplayInfo {
  label: string;
  description: string;
}

export const SECTION_DISPLAY_META: Record<string, SectionDisplayInfo> = {
  hero: {
    label: "Top Hero Banner",
    description: "Main headline, action buttons, and primary showcase photo.",
  },
  company_intro: {
    label: "Company Introduction",
    description: "Short story about your business and key trust highlights.",
  },
  categories: {
    label: "Product Categories Grid",
    description: "Heading shown above your active fragrance categories.",
  },
  industries: {
    label: "Industries Served",
    description: "List of industries displayed on the homepage.",
  },
  manufacturing_qc: {
    label: "Manufacturing & Quality Steps",
    description: "Step-by-step production and quality control stages.",
  },
  featured_products: {
    label: "Featured Formulations",
    description: "Heading for your highlighted wholesale products.",
  },
  gallery_testimonials: {
    label: "Facility Gallery & Reviews",
    description: "Heading above your factory photos and partner reviews.",
  },
  bulk_cta: {
    label: "Bulk Quotation Banner",
    description: "Call-to-action strip encouraging wholesale enquiries.",
  },
};

export const SITE_PAGE_PRESETS: Array<{ value: string; label: string }> = [
  { value: "/", label: "Home Page (/)" },
  { value: "/about", label: "About / Company Overview (/about)" },
  { value: "/products", label: "Products Catalogue (/products)" },
  {
    value: "/products?view=ratelist",
    label: "Wholesale Rate Sheet (/products?view=ratelist)",
  },
  { value: "/industries", label: "Industries We Serve (/industries)" },
  { value: "/manufacturing", label: "Manufacturing & QC (/manufacturing)" },
  { value: "/gallery", label: "Factory Gallery (/gallery)" },
  { value: "/enquiry", label: "Bulk Enquiry Form (/enquiry)" },
  { value: "/contact", label: "Contact & Bank Details (/contact)" },
  { value: "/consultancy", label: "Consultancy Home (/consultancy)" },
  {
    value: "/consultancy/packages",
    label: "Membership Plans (/consultancy/packages)",
  },
];

export const CMS_INFO_PAGE_OPTIONS: Array<{
  value: string;
  label: string;
  defaultTitle: string;
}> = [
  {
    value: "about",
    label: "About / Company Overview (/about)",
    defaultTitle: "About Devashish Perfumery House",
  },
  {
    value: "industries",
    label: "Industries We Serve (/industries)",
    defaultTitle: "Industries We Serve",
  },
  {
    value: "manufacturing",
    label: "Manufacturing & Quality Control (/manufacturing)",
    defaultTitle: "Manufacturing & Quality Control",
  },
  {
    value: "gallery",
    label: "Factory & Product Gallery (/gallery)",
    defaultTitle: "Factory & Product Gallery",
  },
];

export const MEDIA_CATEGORY_OPTIONS = [
  { value: "Facility", label: "Factory & Facility" },
  { value: "Manufacturing", label: "Manufacturing & Blending" },
  { value: "Products", label: "Fragrance Formulations" },
  { value: "Quality Control", label: "Quality Control Lab" },
  { value: "Packaging", label: "Bulk Drums & Packaging" },
  { value: "Events", label: "Trade & Exhibitions" },
];

export const REVIEW_RATING_OPTIONS = [
  { value: "5", label: "5 Stars — Excellent" },
  { value: "4", label: "4 Stars — Very Good" },
  { value: "3", label: "3 Stars — Good" },
];

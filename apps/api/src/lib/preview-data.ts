import type {
  GalleryItemDto,
  HomepageSectionDto,
  NavigationItemDto,
  TestimonialDto,
} from "@devashish/shared";
import {
  OFFICIAL_CATEGORIES,
  OFFICIAL_COMPANY_IDENTITY,
  OFFICIAL_RATE_LIST_PRODUCTS,
} from "./rate-list-catalog";
import { SUBSCRIPTION_PACKAGES } from "./vendor-directory";

export const PREVIEW_IDENTITY = OFFICIAL_COMPANY_IDENTITY;
export const PREVIEW_CATEGORIES = OFFICIAL_CATEGORIES;
export const PREVIEW_PRODUCTS = OFFICIAL_RATE_LIST_PRODUCTS;

export const PREVIEW_NAV: NavigationItemDto[] = [
  {
    id: "nav-main-1",
    vertical: "main",
    parentId: null,
    label: "Home",
    href: "/",
    sortOrder: 1,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "nav-main-2",
    vertical: "main",
    parentId: null,
    label: "Company",
    href: "/about",
    sortOrder: 2,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "nav-main-3",
    vertical: "main",
    parentId: null,
    label: "Rate List & Products",
    href: "/products",
    sortOrder: 3,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "nav-main-4",
    vertical: "main",
    parentId: null,
    label: "Industries",
    href: "/industries",
    sortOrder: 4,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "nav-main-5",
    vertical: "main",
    parentId: null,
    label: "Manufacturing",
    href: "/manufacturing",
    sortOrder: 5,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "nav-main-6",
    vertical: "main",
    parentId: null,
    label: "Gallery",
    href: "/gallery",
    sortOrder: 6,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "nav-main-7",
    vertical: "main",
    parentId: null,
    label: "Contact & Bank",
    href: "/contact",
    sortOrder: 7,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "nav-con-1",
    vertical: "consultancy",
    parentId: null,
    label: "Consultancy Home",
    href: "/consultancy",
    sortOrder: 1,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "nav-con-2",
    vertical: "consultancy",
    parentId: null,
    label: "Packages",
    href: "/consultancy/packages",
    sortOrder: 2,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "nav-con-3",
    vertical: "consultancy",
    parentId: null,
    label: "Student Portal",
    href: "/consultancy/dashboard",
    sortOrder: 3,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "nav-con-4",
    vertical: "consultancy",
    parentId: null,
    label: "B2B Manufacturing",
    href: "/",
    sortOrder: 4,
    isVisible: true,
    openInNewTab: false,
  },
];

export const PREVIEW_SECTIONS: HomepageSectionDto[] = [
  {
    id: "sec-1",
    sectionKey: "hero",
    title: "Hero Banner",
    sortOrder: 1,
    isVisible: true,
    contentJson: {
      eyebrow: "Established 2002 • Palda & Machal, Indore (M.P.)",
      headline: "Industrial Fragrance Expertise",
      subheadline:
        "107 official rate-listed industrial perfumes & royal attars (plus 400+ custom formulations) serving agarbatti, dhoop, soap, phenyl, and home-care manufacturers.",
      primary_cta_label: "Explore Rate List & Catalogue",
      primary_cta_href: "/products",
      secondary_cta_label: "Request Bulk Quote",
      secondary_cta_href: "/enquiry",
    },
  },
  {
    id: "sec-2",
    sectionKey: "company_intro",
    title: "Company Introduction",
    sortOrder: 2,
    isVisible: true,
    contentJson: {
      eyebrow: "Since 2002 • Led by Mr. Ashish Vyas",
      headline: "Precision B2B Fragrance Compounding",
      body: "Operating across Palda and Machal manufacturing facilities in Indore, Devashish Perfumery House delivers consistent batch quality, transparent Excl. & Incl. GST wholesale rates, and reliable dispatch with a 5 Kg minimum order quantity.",
      metrics: [
        { label: "Established", value: "2002" },
        { label: "Official Rate SKUs", value: "107+" },
        { label: "Minimum Order", value: "5 Kg" },
      ],
    },
  },
  {
    id: "sec-3",
    sectionKey: "categories",
    title: "Product Categories",
    sortOrder: 3,
    isVisible: true,
    contentJson: { headline: "Core Fragrance Categories" },
  },
  {
    id: "sec-4",
    sectionKey: "industries",
    title: "Industries We Serve",
    sortOrder: 4,
    isVisible: true,
    contentJson: {
      headline: "Industries We Serve",
      items: [
        "Agarbatti",
        "Dhoop",
        "Soap",
        "Phenyl & Floor Cleaner",
        "Room Freshener",
        "Diffuser Oil",
        "Holi / Gulaal",
        "Hand Sanitizer",
      ],
    },
  },
  {
    id: "sec-5",
    sectionKey: "manufacturing_qc",
    title: "Manufacturing & QC Process",
    sortOrder: 5,
    isVisible: true,
    contentJson: {
      headline: "4-Stage Manufacturing & Quality Control",
      steps: [
        { step: 1, title: "Raw Material Sourcing" },
        { step: 2, title: "Precision Blending" },
        { step: 3, title: "Batch QC Testing" },
        { step: 4, title: "Bulk Packaging" },
      ],
    },
  },
  {
    id: "sec-6",
    sectionKey: "featured_products",
    title: "Featured B2B Formulations",
    sortOrder: 6,
    isVisible: true,
    contentJson: {
      headline: "Featured Formulations & Official Rate List Highlights",
    },
  },
  {
    id: "sec-7",
    sectionKey: "gallery_testimonials",
    title: "Factory Gallery & Verified B2B Reviews",
    sortOrder: 7,
    isVisible: true,
    contentJson: { headline: "Facility, QC Lab & Partner Trust" },
  },
  {
    id: "sec-8",
    sectionKey: "bulk_cta",
    title: "Bulk Enquiry Banner",
    sortOrder: 8,
    isVisible: true,
    contentJson: {
      headline: "Need Bulk Fragrance Formulations or Advance Order Booking?",
      cta_label: "Submit Bulk Enquiry",
      cta_href: "/enquiry",
    },
  },
];

export const PREVIEW_GALLERY: GalleryItemDto[] = [
  {
    id: "gal-1",
    title: "Palda Compounding Unit",
    caption: "Primary automated & semi-automated industrial compounding bay",
    altText: "Palda Compounding Unit",
    mediaUrl: "/images/products/sandalwood.svg",
    mediaType: "image",
    category: "Facility",
    sortOrder: 1,
    isVisible: true,
  },
  {
    id: "gal-2",
    title: "Olfactory QC & Burn Lab",
    caption: "Standardized stick burn & alkali-stability validation bench",
    altText: "Olfactory QC Lab",
    mediaUrl: "/images/products/floral.svg",
    mediaType: "image",
    category: "Quality Control",
    sortOrder: 2,
    isVisible: true,
  },
  {
    id: "gal-3",
    title: "Machal Attar & Drum Dispatch",
    caption:
      "Tamper-evident 5 Kg, 25 Kg HDPE & 200 Kg industrial drum dispatch",
    altText: "Bulk Drum Dispatch",
    mediaUrl: "/images/products/oudh.svg",
    mediaType: "image",
    category: "Dispatch",
    sortOrder: 3,
    isVisible: true,
  },
];

export const PREVIEW_TESTIMONIALS: TestimonialDto[] = [
  {
    id: "test-1",
    clientName: "Rajesh Agrawal",
    companyName: "Shree Mahakal Incense Industries",
    location: "Ujjain, M.P.",
    quote:
      "Batch consistency across our monthly Divine Sandalwood and Majestic Mogra orders has zero drift—critical for repeat distributor demand.",
    rating: 5,
    isVerified: true,
    sortOrder: 1,
    isVisible: true,
  },
  {
    id: "test-2",
    clientName: "Sandeep Jain",
    companyName: "Narmada Hygiene & Cleaners Pvt. Ltd.",
    location: "Indore, M.P.",
    quote:
      "Fresh Lemongrass and Pine Forest emulsifiers cut our fragrance cost per litre while keeping cold-throw intact.",
    rating: 5,
    isVerified: true,
    sortOrder: 2,
    isVisible: true,
  },
  {
    id: "test-3",
    clientName: "Imran Qureshi",
    companyName: "Malwa Fine Attar & Dhoop Co.",
    location: "Bhopal, M.P.",
    quote:
      "Oudh Navab and Dev Sandal Special give lasting depth to our premium cone and masala stick ranges.",
    rating: 5,
    isVerified: true,
    sortOrder: 3,
    isVisible: true,
  },
];

export const PREVIEW_PACKAGES = SUBSCRIPTION_PACKAGES;

export const PREVIEW_CMS_PAGES: Record<
  string,
  { title: string; contentJson: Record<string, unknown> }
> = {
  about: {
    title: "About Devashish Perfumery House",
    contentJson: {
      headline: "Two Decades of Industrial Fragrance Compounding Since 2002",
      body: "Founded in 2002 by Mr. Ashish Vyas in Indore, Devashish Perfumery House manufactures 400+ consistent industrial perfume formulations serving incense, personal care, home hygiene, and seasonal brands.",
      highlights: [
        "Palda Plant (14, Udhyog Puri, Nemawar Road, Indore)",
        "Machal Plant (Khasra No. 524, Gawla Road, Madhya Pradesh)",
        "Strict olfactory batch-retention testing before dispatch",
      ],
    },
  },
  industries: {
    title: "Industries We Serve",
    contentJson: {
      headline: "Engineered Formulations for Every Industrial Base",
      body: "Select substrates demand specific flash points, pH stability, and carrier solubility. Our perfumery lab tailors every compound for real factory operating conditions.",
    },
  },
  manufacturing: {
    title: "Manufacturing & Quality Control",
    contentJson: {
      headline: "4-Stage Quality Assurance Across Palda & Machal",
      body: "Every batch undergoes raw aromatic grading, calibrated precision compounding, application burn/stability trials, and sealed HDPE or GI drum packaging.",
    },
  },
  gallery: {
    title: "Facility & Laboratory Gallery",
    contentJson: {
      headline: "Inside Our Compounding & QC Operations",
    },
  },
  contact: {
    title: "Contact & Official Bank Details",
    contentJson: {
      headline: "Connect with Our Bulk Fragrance & Advance Payment Desk",
    },
  },
};

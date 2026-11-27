import type {
  CategoryDto,
  CompanyIdentitySettings,
  GalleryItemDto,
  HomepageSectionDto,
  NavigationItemDto,
  PackageDto,
  ProductDto,
  TestimonialDto,
} from "@devashish/shared";

/**
 * Local showcase snapshot mirroring prisma/seed.ts.
 * Used ONLY when DATABASE_URL is unset AND LOCAL_PREVIEW_MODE === "true" in local .dev.vars.
 */
export const PREVIEW_IDENTITY: CompanyIdentitySettings = {
  business_name: "Devashish Perfumery House",
  established_year: 2002,
  founder: "Mr. Ashish Vyas",
  phone: "+91 75668 06680",
  whatsapp: "+917566806680",
  primary_email: "info@devashishperfumeryhouse.com",
  secondary_email: "devashishperfumeryhouse@gmail.com",
  working_hours: "Monday - Saturday, 10:00 AM - 07:00 PM",
  palda_address:
    "14, Udhyog Puri, Nemawar Road, Near Krishna Dharam Kata, Palda, Indore, M.P.",
  machal_address:
    "Khasra No. 524, 2/2/2, Gawla Road, Machal, Madhya Pradesh 453001",
};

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
    label: "Products",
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
    label: "Contact",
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

export const PREVIEW_CATEGORIES: CategoryDto[] = [
  {
    id: "cat-1",
    parentId: null,
    name: "Agarbatti & Dhoop Fragrances",
    slug: "agarbatti-dhoop-fragrances",
    description:
      "High-retention oil-soluble compounds engineered for charcoal, flora, and masala incense manufacturing.",
    imageUrl: null,
    altText: "Agarbatti & Dhoop Fragrances",
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "cat-2",
    parentId: null,
    name: "Soaps, Detergents & Personal Care",
    slug: "soaps-detergents-personal-care",
    description:
      "Alkali-stable fragrance compounds formulated for bathing bars, detergent powders, and liquid handwash.",
    imageUrl: null,
    altText: "Soaps and Detergent Fragrances",
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "cat-3",
    parentId: null,
    name: "Phenyl, Floor & Home Care",
    slug: "phenyl-floor-home-care",
    description:
      "Emulsified pine, citrus, lemongrass, and floral profiles built for black/white phenyl and surface cleaners.",
    imageUrl: null,
    altText: "Home Care Fragrances",
    sortOrder: 3,
    isActive: true,
  },
  {
    id: "cat-4",
    parentId: null,
    name: "Aromatic Oils, Diffusers & Seasonal",
    slug: "aromatic-oils-diffusers-seasonal",
    description:
      "Reed diffuser bases, room fresheners, sanitizer scents, and skin-safe Holi/Gulaal fragrance compounds.",
    imageUrl: null,
    altText: "Aromatic Oils and Diffusers",
    sortOrder: 4,
    isActive: true,
  },
];

export const PREVIEW_PRODUCTS: ProductDto[] = [
  {
    id: "prod-1",
    categoryId: "cat-1",
    name: "Mysore Sandalwood Classic 204",
    slug: "mysore-sandalwood-classic-204",
    sku: "DPH-AG-204",
    fragranceFamily: "Woody & Sandal",
    industries: ["Agarbatti", "Dhoop"],
    shortDescription:
      "Creamy sandalwood heart with high cold-throw and slow burn stability for premium masala & black sticks.",
    description:
      "Engineered for high DEP compatibility and consistent batch-to-batch burn profile in automatic dipping setups.",
    moq: "25 Kg HDPE Drum",
    packagingSizes: ["5 Kg Jerrycan", "25 Kg HDPE Drum", "200 Kg GI Barrel"],
    specificationsJson: {
      flashPoint: "98°C",
      dosageAgarbatti: "18–25% with DEP",
      appearance: "Pale Amber Clear Liquid",
    },
    imagesJson: [],
    priceInr: null,
    showPrice: false,
    isFeatured: true,
    status: "published",
  },
  {
    id: "prod-2",
    categoryId: "cat-1",
    name: "Moghra Bloom Industrial Concentrate",
    slug: "moghra-bloom-industrial-concentrate",
    sku: "DPH-AG-118",
    fragranceFamily: "Floral",
    industries: ["Agarbatti", "Dhoop", "Room Freshener"],
    shortDescription:
      "Authentic Indian night-jasmine floral booster designed for high diffusion across dipped & flora sticks.",
    description:
      "Balanced white floral formulation resistant to heat degradation during incense combustion.",
    moq: "25 Kg HDPE Drum",
    packagingSizes: ["5 Kg", "25 Kg", "50 Kg"],
    specificationsJson: {
      dosageAgarbatti: "15–20%",
      solubility: "Oil / DEP Soluble",
    },
    imagesJson: [],
    priceInr: null,
    showPrice: false,
    isFeatured: true,
    status: "published",
  },
  {
    id: "prod-3",
    categoryId: "cat-2",
    name: "Alkali-Guard Lime & Neem Soap Blend",
    slug: "alkali-guard-lime-neem-soap-blend",
    sku: "DPH-SP-309",
    fragranceFamily: "Citrus & Herbal",
    industries: ["Soap", "Hand Sanitizer"],
    shortDescription:
      "Stable citrus-herbal perfume engineered against high-pH saponification fade and yellowing.",
    description:
      "Tested for TFM 60–76% toilet soaps and syndet bars with zero rancidity drift.",
    moq: "25 Kg Aluminum/HDPE",
    packagingSizes: ["5 Kg", "25 Kg", "200 Kg"],
    specificationsJson: {
      phStability: "pH 8.5 – 11.0",
      dosageSoap: "1.2% – 1.8%",
    },
    imagesJson: [],
    priceInr: null,
    showPrice: false,
    isFeatured: true,
    status: "published",
  },
  {
    id: "prod-4",
    categoryId: "cat-3",
    name: "Pine-Lemongrass Emulsifier Pro 501",
    slug: "pine-lemongrass-emulsifier-pro-501",
    sku: "DPH-PH-501",
    fragranceFamily: "Fresh & Pine",
    industries: ["Phenyl & Floor Cleaner", "Room Freshener"],
    shortDescription:
      "Concentrated crisp pine-lemongrass fragrance formulated for milky white phenyl & floor cleaner bases.",
    description:
      "Self-emulsifying profile delivering lingering freshness at economical per-litre cost.",
    moq: "50 Kg Drum",
    packagingSizes: ["25 Kg", "50 Kg", "200 Kg"],
    specificationsJson: {
      dilutionRatio: "1:40 Water Emulsion Ready",
      appearance: "Clear Straw Liquid",
    },
    imagesJson: [],
    priceInr: null,
    showPrice: false,
    isFeatured: true,
    status: "published",
  },
  {
    id: "prod-5",
    categoryId: "cat-4",
    name: "Royal Rosewater Diffuser Base",
    slug: "royal-rosewater-diffuser-base",
    sku: "DPH-DF-412",
    fragranceFamily: "Floral & Oriental",
    industries: ["Diffuser Oil", "Room Freshener", "Holi / Gulaal"],
    shortDescription:
      "Clean damask-rose aromatic concentrate for reed diffusers, aerosol sprays, and herbal gulaal.",
    description:
      "Skin-considerate composition formulated for high capillary travel in rattan reeds and low-dust gulaal.",
    moq: "10 Kg Carboy",
    packagingSizes: ["5 Kg", "10 Kg", "25 Kg"],
    specificationsJson: {
      carrierCompatibility: "DPM / Alcohol / Talc",
    },
    imagesJson: [],
    priceInr: null,
    showPrice: false,
    isFeatured: false,
    status: "published",
  },
  {
    id: "prod-6",
    categoryId: "cat-1",
    name: "Kasturi Amber Deep Fixative",
    slug: "kasturi-amber-deep-fixative",
    sku: "DPH-AG-620",
    fragranceFamily: "Resinous & Amber",
    industries: ["Agarbatti", "Dhoop"],
    shortDescription:
      "Heavy musky-amber base note extending stick burning retention and cold pouch projection.",
    description:
      "Ideal standalone compound or fixative booster for traditional temple and export-grade incense.",
    moq: "25 Kg Drum",
    packagingSizes: ["5 Kg", "25 Kg", "200 Kg"],
    specificationsJson: {
      retentionHours: "12+ Hours Post-Burn",
    },
    imagesJson: [],
    priceInr: null,
    showPrice: false,
    isFeatured: false,
    status: "published",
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
      eyebrow: "Established 2002 • Palda & Machal, Indore",
      headline: "Industrial Fragrance Expertise",
      subheadline:
        "400+ industrial perfume formulations engineered for agarbatti, dhoop, soap, phenyl, diffuser, and home-care manufacturers across India.",
      primary_cta_label: "Explore 400+ Catalogue",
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
      body: "From raw aromatic ingredient selection to batch-tested industrial blending across our Palda and Machal manufacturing facilities in Indore, Devashish Perfumery House powers consistent scent identity for high-volume manufacturers.",
      metrics: [
        { label: "Established", value: "2002" },
        { label: "Formulations", value: "400+" },
        { label: "Manufacturing Units", value: "Palda & Machal" },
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
    contentJson: { headline: "Featured B2B Formulations" },
  },
  {
    id: "sec-7",
    sectionKey: "gallery_testimonials",
    title: "Factory Gallery & Verified B2B Reviews",
    sortOrder: 7,
    isVisible: true,
    contentJson: { headline: "Facility & Partner Trust" },
  },
  {
    id: "sec-8",
    sectionKey: "bulk_cta",
    title: "Bulk Enquiry Banner",
    sortOrder: 8,
    isVisible: true,
    contentJson: {
      headline: "Need Bulk Fragrance Formulations or Custom Compounding?",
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
    mediaUrl:
      "https://images.unsplash.com/photo-1615486511484-92e172cc4fe0?auto=format&fit=crop&w=900&q=80",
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
    mediaUrl:
      "https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=900&q=80",
    mediaType: "image",
    category: "Quality Control",
    sortOrder: 2,
    isVisible: true,
  },
  {
    id: "gal-3",
    title: "Machal Bulk Drum Dispatch",
    caption: "Tamper-evident 25 Kg HDPE & 200 Kg industrial drum dispatch",
    altText: "Bulk Drum Dispatch",
    mediaUrl:
      "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80",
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
      "Batch consistency across our 250 Kg monthly sandal and flora orders has zero drift—critical for repeat distributor demand.",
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
      "Their alkali-stable soap and pine phenyl compounds cut our fragrance cost per litre by 18% while improving shelf retention.",
    rating: 5,
    isVerified: true,
    sortOrder: 2,
    isVisible: true,
  },
];

export const PREVIEW_PACKAGES: PackageDto[] = [
  {
    id: "pkg-starter",
    name: "Starter Blueprint",
    slug: "starter-blueprint",
    tagline: "Core setup roadmap for first-time agarbatti unit founders",
    priceInr: 4999,
    validityDays: 180,
    featuresJson: [
      "Modules 1–3: Registration, Raw Materials & Machine Selection",
      "Premix ratio calculator & compliance checklist PDFs",
      "Verified Starter Supplier Directory",
      "6 months student portal access",
    ],
    consultationCredits: 1,
    liveClassQuota: 2,
    sortOrder: 1,
    isFeatured: false,
    isActive: true,
    moduleIds: ["mod-1", "mod-2", "mod-3"],
  },
  {
    id: "pkg-growth",
    name: "Growth Manufacturing Mastery",
    slug: "growth-manufacturing-mastery",
    tagline: "Complete 7-module production, fragrance & wholesale scaling",
    priceInr: 14999,
    validityDays: 365,
    featuresJson: [
      "All 7 Curriculum Modules (Foundation to Scaling)",
      "DEP Dilution Lab & Fragrance Blending Masterclasses",
      "Full Verified Raw Material, Stick & Machine Supplier Directory",
      "3x 1-on-1 Factory Setup Mentorship Bookings + Live Q&A",
    ],
    consultationCredits: 3,
    liveClassQuota: 8,
    sortOrder: 2,
    isFeatured: true,
    isActive: true,
    moduleIds: ["mod-1", "mod-2", "mod-3", "mod-4", "mod-5", "mod-6", "mod-7"],
  },
  {
    id: "pkg-turnkey",
    name: "Complete Turnkey Advisory",
    slug: "complete-turnkey-advisory",
    tagline: "Dedicated end-to-end plant launch & custom signature scents",
    priceInr: 34999,
    validityDays: 730,
    featuresJson: [
      "All 7 Modules + Lifetime Archive Updates (24 Months)",
      "8x Direct 1-on-1 Sessions with Mr. Ashish Vyas",
      "Custom Signature Agarbatti Fragrance Formulation Guidance",
      "Export Documentation & Private-Label Retail Playbook",
    ],
    consultationCredits: 8,
    liveClassQuota: 24,
    sortOrder: 3,
    isFeatured: false,
    isActive: true,
    moduleIds: ["mod-1", "mod-2", "mod-3", "mod-4", "mod-5", "mod-6", "mod-7"],
  },
];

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
    title: "Contact Devashish Perfumery House",
    contentJson: {
      headline: "Connect with Our Bulk Fragrance & Sample Dispatch Team",
    },
  },
};

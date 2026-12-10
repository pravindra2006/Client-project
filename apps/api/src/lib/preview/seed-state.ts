import { toSlug } from "@devashish/shared";
import type { PreviewDatabaseState, PreviewRow } from "../../types";
import { deterministicUuid } from "../security";
import {
  DEFAULT_CONSULTANCY_CONFIG,
  FULL_VENDOR_DIRECTORY,
  OFFICIAL_CATEGORIES,
  OFFICIAL_COMPANY_IDENTITY,
  OFFICIAL_RATE_LIST_PRODUCTS,
  PREVIEW_CMS_PAGES,
  PREVIEW_GALLERY,
  PREVIEW_NAV,
  PREVIEW_SECTIONS,
  PREVIEW_TESTIMONIALS,
  SUBSCRIPTION_PACKAGES,
} from "../catalog";

function buildInitialPreviewState(): PreviewDatabaseState {
  const now = new Date();
  const catIdMap = new Map<string, string>();

  const categories = OFFICIAL_CATEGORIES.map((cat) => {
    const uuid = deterministicUuid(`cat:${cat.id}`);
    catIdMap.set(cat.id, uuid);
    return { ...cat, id: uuid, createdAt: now, updatedAt: now };
  });

  const products = OFFICIAL_RATE_LIST_PRODUCTS.map((prod) => ({
    ...prod,
    id: deterministicUuid(`prod:${prod.id}`),
    categoryId:
      catIdMap.get(prod.categoryId) ??
      deterministicUuid(`cat:${prod.categoryId}`),
    createdAt: now,
    updatedAt: now,
  }));

  const mod1 = deterministicUuid("mod:1");
  const mod2 = deterministicUuid("mod:2");
  const mod3 = deterministicUuid("mod:3");

  const modules: PreviewRow[] = [
    {
      id: mod1,
      moduleNumber: 1,
      title: "Verified City Vendor Directory Access",
      summary:
        "Perfume & attar compounders, bamboo sticks, wood powder, jiggit & premix suppliers across major Indian hubs.",
      sortOrder: 1,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: mod2,
      moduleNumber: 2,
      title: "Social Media, Reels & Brand Growth Agencies",
      summary:
        "Vetted Instagram, YouTube, packaging print houses and marketplace creative partners for fragrance brands.",
      sortOrder: 2,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: mod3,
      moduleNumber: 3,
      title: "Machinery, Compliance & Margin Scaling",
      summary:
        "Automatic agarbatti/dhoop machinery dealers plus GST, GS1 barcode and LMPC setup specialists.",
      sortOrder: 3,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const lessons: PreviewRow[] = [
    {
      id: deterministicUuid("lesson:1"),
      moduleId: mod1,
      title: "How to Negotiate MOQs & Verify Sample Consistency",
      durationMinutes: 18,
      videoPath: null,
      contentMd:
        "Checklist for requesting sample dipped sticks, verifying DEP carrier purity, and comparing city-wise landed freight.",
      sortOrder: 1,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const packageModules: PreviewRow[] = [];
  const packages = SUBSCRIPTION_PACKAGES.map((pkg, idx) => {
    const uuid = deterministicUuid(`pkg:${pkg.id}`);
    const linkedMods =
      idx === 0 ? [mod1] : idx === 1 ? [mod1, mod2] : [mod1, mod2, mod3];
    for (const mId of linkedMods) {
      packageModules.push({
        id: deterministicUuid(`pm:${uuid}:${mId}`),
        packageId: uuid,
        moduleId: mId,
      });
    }
    return { ...pkg, id: uuid, createdAt: now, updatedAt: now };
  });

  const adminId = deterministicUuid("user:preview-super-admin");
  const subscriberId = deterministicUuid("user:preview-subscriber");
  const users: PreviewRow[] = [
    {
      id: adminId,
      name: "Devashish Super Admin",
      email: "admin@devashishperfumeryhouse.com",
      emailVerified: true,
      image: null,
      phone: "+91 75668 06680",
      companyName: "Devashish Perfumery House",
      role: "super_admin",
      status: "active",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: now,
      planReminderSentAt: null,
    },
    {
      id: subscriberId,
      name: "Aarav Deshmukh",
      email: "aarav@malwafragrances.in",
      emailVerified: true,
      image: null,
      phone: "+91 98265 11204",
      companyName: "Malwa Fragrances & Sticks",
      role: "student",
      status: "active",
      createdAt: now,
      updatedAt: now,
      planReminderSentAt: null,
    },
  ];

  const defaultPkg = packages[1] ?? packages[0];
  const defaultPkgUuid = defaultPkg?.id ?? deterministicUuid("pkg:fallback");
  const defaultAmountPaise = Math.round(
    Number(defaultPkg?.priceInr ?? 4999) * 100,
  );
  const paymentId = deterministicUuid("pay:preview-1");
  const payments: PreviewRow[] = [
    {
      id: paymentId,
      userId: subscriberId,
      packageId: defaultPkgUuid,
      razorpayOrderId: "order_preview_2026_001",
      razorpayPaymentId: "pay_preview_2026_001",
      razorpaySignature: null,
      amountPaise: defaultAmountPaise,
      currency: "INR",
      status: "captured",
      verifiedAt: now,
      refundedAt: null,
      metadataJson: {},
      createdAt: now,
      updatedAt: now,
    },
  ];

  const enrollmentId = deterministicUuid("enr:preview-1");
  const enrollments: PreviewRow[] = [
    {
      id: enrollmentId,
      userId: subscriberId,
      packageId: defaultPkgUuid,
      paymentId,
      status: "active",
      startsAt: now,
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      grantedBy: null,
      notes: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const liveClasses: PreviewRow[] = [
    {
      id: deterministicUuid("live:preview-1"),
      packageId: defaultPkgUuid,
      title: "Live City Sourcing & Margin Strategy Workshop",
      description:
        "Interactive Q&A with Mr. Ashish Vyas on choosing Indore, Kannauj & Bengaluru raw material partners.",
      instructorName: "Mr. Ashish Vyas",
      scheduledAt: nextWeek,
      durationMinutes: 60,
      meetingUrl: "https://meet.google.com/devashish-advisory",
      status: "scheduled",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const consultationBookings: PreviewRow[] = [
    {
      id: deterministicUuid("booking:preview-1"),
      userId: subscriberId,
      enrollmentId,
      topic: "Launching a 12-SKU Premium Masala Stick Line in M.P.",
      notes: "Need box printer + DEP/perfume ratio check",
      slotAt: nextWeek,
      status: "pending",
      meetingUrl: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const enquiries: PreviewRow[] = [
    {
      id: deterministicUuid("enq:preview-1"),
      name: "Vikas Sharma",
      companyName: "Ujjain Sugandh Enterprises",
      businessType: "Agarbatti Manufacturer",
      email: "purchase@ujjainsugandh.in",
      phone: "+91 98262 77810",
      whatsapp: "+91 98262 77810",
      city: "Ujjain",
      productsJson: [
        { name: "DEV SANDAL SPECIAL", sku: "DPH-PF-026", quantity: "25 Kg" },
        { name: "MAJESTIC MOGRA", sku: "DPH-PF-051", quantity: "15 Kg" },
      ],
      quantityReq: "40 Kg Total",
      message: "Please share proforma invoice and transport dispatch schedule.",
      status: "new",
      assignedTo: null,
      internalNotes: null,
      sourcePage: "/enquiry",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const serviceCategories: PreviewRow[] = (
    DEFAULT_CONSULTANCY_CONFIG.vendorCategories ?? []
  ).map((vc) => ({
    id: deterministicUuid(`sc:${vc.id}`),
    slug: toSlug(vc.shortTag || vc.name),
    name: vc.name,
    shortTag: vc.shortTag ?? null,
    description: vc.description,
    icon: vc.icon,
    badge: vc.badge ?? null,
    priceLabel: vc.priceLabel ?? null,
    turnaround: vc.turnaround ?? null,
    highlightsJson: vc.highlights ?? [],
    addToFormChecklist: vc.addToFormChecklist !== false,
    sortOrder: vc.sortOrder,
    isVisible: vc.isVisible !== false,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }));

  const supplierRows: PreviewRow[] = FULL_VENDOR_DIRECTORY.map((v) => ({
    ...v,
    id: deterministicUuid(`ven:${v.id}`),
    moduleId: null,
    capacityNotes: null,
    verificationStatus: v.isVerified ? "verified" : "pending",
    displayApproved: true,
    verifiedAt: v.isVerified ? now : null,
    verifiedBy: adminId,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }));

  const vendorCategoryRelations: PreviewRow[] = [];
  for (const sup of supplierRows) {
    const matchedCat = serviceCategories.find(
      (c) =>
        String(c.name).toLowerCase() === String(sup.category).toLowerCase(),
    );
    if (matchedCat) {
      vendorCategoryRelations.push({
        vendorId: sup.id,
        categoryId: matchedCat.id,
        isPrimary: true,
        createdAt: now,
      });
    }
  }

  const consultancyPageId = deterministicUuid("cpage:consultancy");
  const initialRevisionId = deterministicUuid("crev:consultancy:v1");
  const consultancyPages: PreviewRow[] = [
    {
      id: consultancyPageId,
      slug: "consultancy",
      title: "Agarbatti & Fragrance Business Consultancy",
      draftBlocksJson: DEFAULT_CONSULTANCY_CONFIG.sections ?? [],
      draftFormJson: DEFAULT_CONSULTANCY_CONFIG.formConfig ?? { fields: [] },
      draftMetaJson: {
        brandTitle: DEFAULT_CONSULTANCY_CONFIG.brandTitle,
        benefitsHeading: DEFAULT_CONSULTANCY_CONFIG.benefitsHeading,
        benefitsList: DEFAULT_CONSULTANCY_CONFIG.benefitsList ?? [],
      },
      draftVersion: 1,
      publishedRevisionId: initialRevisionId,
      updatedBy: adminId,
      createdAt: now,
      updatedAt: now,
    },
  ];
  const pageRevisions: PreviewRow[] = [
    {
      id: initialRevisionId,
      pageId: consultancyPageId,
      version: 1,
      blocksJson: DEFAULT_CONSULTANCY_CONFIG.sections ?? [],
      formJson: DEFAULT_CONSULTANCY_CONFIG.formConfig ?? { fields: [] },
      metaJson: {
        brandTitle: DEFAULT_CONSULTANCY_CONFIG.brandTitle,
        benefitsHeading: DEFAULT_CONSULTANCY_CONFIG.benefitsHeading,
        benefitsList: DEFAULT_CONSULTANCY_CONFIG.benefitsList ?? [],
      },
      changelog: "Initial published consultancy snapshot",
      status: "published",
      publishedBy: adminId,
      publishedAt: now,
      createdAt: now,
    },
  ];

  const defaultOrgId = deterministicUuid("org:devashish");
  const organizations: PreviewRow[] = [
    {
      id: defaultOrgId,
      name: "Devashish Perfumery House",
      slug: "devashish-perfumery-house",
      city: "Indore",
      gstNumber: null,
      createdAt: now,
      updatedAt: now,
    },
  ];
  const organizationMembers: PreviewRow[] = [
    {
      id: deterministicUuid("orgmem:admin"),
      organizationId: defaultOrgId,
      userId: adminId,
      studioRole: "super_admin",
      permissionsJson: ["*"],
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    siteSettings: [
      {
        id: deterministicUuid("setting:company_identity"),
        key: "company_identity",
        groupName: "identity",
        valueJson: { ...OFFICIAL_COMPANY_IDENTITY },
        updatedBy: adminId,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: deterministicUuid("setting:consultancy_config"),
        key: "consultancy_config",
        groupName: "consultancy",
        valueJson: { ...DEFAULT_CONSULTANCY_CONFIG },
        updatedBy: adminId,
        createdAt: now,
        updatedAt: now,
      },
    ],
    homepageSections: PREVIEW_SECTIONS.map((s) => ({
      ...s,
      id: deterministicUuid(`sec:${s.sectionKey}`),
      createdAt: now,
      updatedAt: now,
    })),
    navigationItems: PREVIEW_NAV.map((n) => ({
      ...n,
      id: deterministicUuid(`nav:${n.id}`),
      createdAt: now,
      updatedAt: now,
    })),
    cmsPages: Object.entries(PREVIEW_CMS_PAGES).map(([slug, page]) => ({
      id: deterministicUuid(`page:${slug}`),
      slug,
      vertical: "main",
      title: page.title,
      contentJson: page.contentJson,
      seoTitle: page.title,
      seoDescription: null,
      ogImageUrl: null,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    })),
    testimonials: PREVIEW_TESTIMONIALS.map((t) => ({
      ...t,
      id: deterministicUuid(`test:${t.id}`),
      createdAt: now,
      updatedAt: now,
    })),
    galleryItems: PREVIEW_GALLERY.map((g) => ({
      ...g,
      id: deterministicUuid(`gal:${g.id}`),
      createdAt: now,
      updatedAt: now,
    })),
    categories,
    products,
    packages,
    packageModules,
    modules,
    lessons,
    lessonResources: [],
    supplierResources: supplierRows,
    liveClasses,
    consultationBookings,
    users,
    previewPasswords: new Map(),
    enrollments,
    learningProgress: [],
    payments,
    coupons: [],
    webhookEvents: [],
    enquiries,
    activityLogs: [
      {
        id: deterministicUuid("log:preview-init"),
        actorId: adminId,
        action: "LOCAL_PREVIEW_READY",
        entityType: "system",
        entityId: "preview-store",
        diffJson: { mode: "local_preview_in_memory" },
        ipAddress: "127.0.0.1",
        createdAt: now,
      },
    ],
    organizations,
    organizationMembers,
    serviceCategories,
    services: [],
    vendorCategoryRelations,
    consultancyPages,
    pageRevisions,
    consultancyLeads: [],
    leadServiceSelections: [],
    leadAnswers: [],
    leadStatusHistory: [],
    quotations: [],
    quotationItems: [],
    vendorShortlists: [],
    businessAssessments: [],
    analyticsEvents: [],
  };
}

let previewStateSingleton: PreviewDatabaseState | null = null;

export function getPreviewStore(): PreviewDatabaseState {
  if (!previewStateSingleton) {
    previewStateSingleton = buildInitialPreviewState();
  }
  return previewStateSingleton;
}

import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";
import { OFFICIAL_COMPANY_IDENTITY } from "../src/lib/rate-list-catalog";
import {
  DEFAULT_CONSULTANCY_CONFIG,
  FULL_VENDOR_DIRECTORY,
  SUBSCRIPTION_PACKAGES,
} from "../src/lib/vendor-directory";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to run prisma/seed.ts");
  }

  const adapter = new PrismaNeon({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    await prisma.siteSetting.upsert({
      where: { key: "company_identity" },
      update: {
        valueJson: OFFICIAL_COMPANY_IDENTITY as unknown as Record<
          string,
          never
        >,
      },
      create: {
        key: "company_identity",
        groupName: "company",
        valueJson: OFFICIAL_COMPANY_IDENTITY as unknown as Record<
          string,
          never
        >,
      },
    });

    await prisma.siteSetting.upsert({
      where: { key: "consultancy_config" },
      update: {},
      create: {
        key: "consultancy_config",
        groupName: "consultancy",
        valueJson: DEFAULT_CONSULTANCY_CONFIG as unknown as Record<
          string,
          never
        >,
      },
    });

    const sections = [
      {
        sectionKey: "hero",
        title: "Hero Banner",
        sortOrder: 1,
        contentJson: {
          headline: "Industrial Fragrance Expertise",
          subheadline:
            "400+ industrial perfume formulations serving agarbatti, soap, phenyl, and home care manufacturers since 2002.",
          primary_cta_label: "Explore Catalogue",
          primary_cta_href: "/products",
          secondary_cta_label: "Request Bulk Quote",
          secondary_cta_href: "/enquiry",
        },
      },
      {
        sectionKey: "company_intro",
        title: "Company Introduction",
        sortOrder: 2,
        contentJson: {
          eyebrow: "Since 2002 | Indore, India",
          headline: "Precision Industrial Fragrance Manufacturing",
          metrics: [
            { label: "Established", value: "2002" },
            { label: "Formulations", value: "400+" },
            { label: "Facility Units", value: "Indore (Palda & Machal)" },
          ],
        },
      },
      {
        sectionKey: "categories",
        title: "Product Categories",
        sortOrder: 3,
        contentJson: { headline: "Core Fragrance Categories" },
      },
      {
        sectionKey: "industries",
        title: "Industries We Serve",
        sortOrder: 4,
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
        sectionKey: "manufacturing_qc",
        title: "Manufacturing & QC Process",
        sortOrder: 5,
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
        sectionKey: "featured_products",
        title: "Featured B2B Formulations",
        sortOrder: 6,
        contentJson: { headline: "Featured Formulations" },
      },
      {
        sectionKey: "gallery_testimonials",
        title: "Factory Gallery & Verified B2B Reviews",
        sortOrder: 7,
        contentJson: { headline: "Facility & Partner Trust" },
      },
      {
        sectionKey: "bulk_cta",
        title: "Bulk Enquiry Banner",
        sortOrder: 8,
        contentJson: {
          headline: "Need Bulk Fragrance Formulations or Custom Compounding?",
          cta_label: "Submit Bulk Enquiry",
          cta_href: "/enquiry",
        },
      },
    ];

    for (const s of sections) {
      await prisma.homepageSection.upsert({
        where: { sectionKey: s.sectionKey },
        update: {},
        create: {
          sectionKey: s.sectionKey,
          title: s.title,
          sortOrder: s.sortOrder,
          contentJson: s.contentJson,
          isVisible: true,
        },
      });
    }

    const existingNav = await prisma.navigationItem.count();
    if (existingNav === 0) {
      await prisma.navigationItem.createMany({
        data: [
          { vertical: "main", label: "Home", href: "/", sortOrder: 1 },
          { vertical: "main", label: "Company", href: "/about", sortOrder: 2 },
          {
            vertical: "main",
            label: "Products",
            href: "/products",
            sortOrder: 3,
          },
          {
            vertical: "main",
            label: "Industries",
            href: "/industries",
            sortOrder: 4,
          },
          {
            vertical: "main",
            label: "Manufacturing",
            href: "/manufacturing",
            sortOrder: 5,
          },
          {
            vertical: "main",
            label: "Gallery",
            href: "/gallery",
            sortOrder: 6,
          },
          {
            vertical: "main",
            label: "Contact",
            href: "/contact",
            sortOrder: 7,
          },
          {
            vertical: "consultancy",
            label: "Consultancy Home",
            href: "/consultancy",
            sortOrder: 1,
          },
          {
            vertical: "consultancy",
            label: "Packages",
            href: "/consultancy/packages",
            sortOrder: 2,
          },
          {
            vertical: "consultancy",
            label: "Partner Portal",
            href: "/consultancy/dashboard",
            sortOrder: 3,
          },
          {
            vertical: "consultancy",
            label: "B2B Manufacturing",
            href: "/",
            sortOrder: 4,
          },
        ],
      });
    }

    const modules = [
      {
        moduleNumber: 1,
        title: "Business Foundation",
        summary:
          "Legal registration (Udyam, GST), capital planning, unit economics, plant layout.",
      },
      {
        moduleNumber: 2,
        title: "Raw Materials",
        summary:
          "Bamboo sticks, charcoal/jiggit/wood powder, premix ratios, quality testing.",
      },
      {
        moduleNumber: 3,
        title: "Machinery & Manufacturing",
        summary:
          "Automatic/semi-automatic machine selection, drying, dipping, maintenance.",
      },
      {
        moduleNumber: 4,
        title: "Perfume & Fragrance",
        summary:
          "DEP dilution ratios, fragrance families, retention testing, blending basics.",
      },
      {
        moduleNumber: 5,
        title: "Packaging & Branding",
        summary:
          "Pouch/box design, MRP/legal metrology compliance, private-label positioning.",
      },
      {
        moduleNumber: 6,
        title: "Sales & Marketing",
        summary:
          "Distributor network, wholesale margins, B2B/B2C channels, sample kits.",
      },
      {
        moduleNumber: 7,
        title: "Business Growth",
        summary:
          "Scaling production, export readiness, multi-SKU portfolio expansion.",
      },
    ];

    for (const m of modules) {
      await prisma.module.upsert({
        where: { moduleNumber: m.moduleNumber },
        update: {},
        create: {
          moduleNumber: m.moduleNumber,
          title: m.title,
          summary: m.summary,
          sortOrder: m.moduleNumber,
          isPublished: true,
        },
      });
    }

    for (const pkg of SUBSCRIPTION_PACKAGES) {
      await prisma.package.upsert({
        where: { slug: pkg.slug },
        update: {
          name: pkg.name,
          tagline: pkg.tagline,
          priceInr: pkg.priceInr,
          validityDays: pkg.validityDays,
          featuresJson: pkg.featuresJson,
          consultationCredits: pkg.consultationCredits,
          liveClassQuota: pkg.liveClassQuota,
          sortOrder: pkg.sortOrder,
          isFeatured: pkg.isFeatured,
          isActive: pkg.isActive,
        },
        create: {
          name: pkg.name,
          slug: pkg.slug,
          tagline: pkg.tagline,
          priceInr: pkg.priceInr,
          validityDays: pkg.validityDays,
          featuresJson: pkg.featuresJson,
          consultationCredits: pkg.consultationCredits,
          liveClassQuota: pkg.liveClassQuota,
          sortOrder: pkg.sortOrder,
          isFeatured: pkg.isFeatured,
          isActive: pkg.isActive,
        },
      });
    }

    const existingSuppliers = await prisma.supplierResource.count();
    if (existingSuppliers === 0) {
      await prisma.supplierResource.createMany({
        data: FULL_VENDOR_DIRECTORY.map((v) => ({
          supplierName: v.supplierName,
          category: v.category,
          city: v.city,
          state: v.state,
          contactPerson: v.contactPerson,
          phone: v.phone,
          whatsappNumber: v.whatsappNumber,
          email: v.email,
          instagramHandle: v.instagramHandle,
          youtubeHandle: v.youtubeHandle,
          websiteUrl: v.websiteUrl,
          supplySpecialty: v.supplySpecialty,
          moqNotes: v.moqNotes,
          rating: v.rating ?? 4.8,
          isVerified: v.isVerified,
          isActive: true,
        })),
      });
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

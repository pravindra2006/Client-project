import {
  toCsv,
  type BusinessAssessmentDto,
  type BusinessRoadmapDto,
  type OnboardingMilestoneDto,
  type PackageDto,
  type PortalOverviewDto,
  type SampleStatus,
  type VendorDirectoryItemDto,
  type VendorShortlistItemDto,
} from "@devashish/shared";
import type { DbClient } from "../../db/prisma";
import type { Prisma } from "../../generated/prisma/client";
import { getActiveEnrollmentAccess } from "../../lib/auth";

export async function getCustomerPortalOverview(
  prisma: DbClient,
  userId: string,
): Promise<PortalOverviewDto> {
  const access = await getActiveEnrollmentAccess(prisma, userId);

  const [
    shortlistedCount,
    leadsCount,
    bookingsCount,
    allActiveVendorsCount,
    allPublishedModules,
    completedProgress,
    packages,
    latestAssessment,
  ] = await Promise.all([
    prisma.vendorShortlist.count({ where: { userId } }),
    prisma.consultancyLead.count({ where: { userId } }),
    prisma.consultationBooking.count({
      where: {
        userId,
        status: { in: ["pending", "confirmed", "completed"] },
      },
    }),
    prisma.supplierResource.count({
      where: { isActive: true, isVerified: true },
    }),
    prisma.module.findMany({
      where: { isPublished: true },
      include: {
        lessons: {
          where: { isPublished: true },
          select: { id: true },
        },
      },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.learningProgress.findMany({
      where: { userId, isCompleted: true },
      select: { lessonId: true },
    }),
    prisma.package.findMany({
      where: { isActive: true },
      include: { packageModules: { select: { moduleId: true } } },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.businessAssessment.findFirst({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const completedLessonIds = new Set(completedProgress.map((p) => p.lessonId));
  const unlockedModuleSet = new Set(access.unlockedModuleIds);

  const unlockedModules = allPublishedModules.filter((m) =>
    unlockedModuleSet.has(m.id),
  );
  const totalLessonsCount = unlockedModules.reduce(
    (sum, m) => sum + m.lessons.length,
    0,
  );
  const completedLessonsCount = unlockedModules.reduce(
    (sum, m) =>
      sum + m.lessons.filter((l) => completedLessonIds.has(l.id)).length,
    0,
  );

  // Milestone 2: At least one unlocked module has all its published lessons completed
  const hasCompletedFirstModule = unlockedModules.some(
    (m) =>
      m.lessons.length > 0 &&
      m.lessons.every((l) => completedLessonIds.has(l.id)),
  );

  const milestones: OnboardingMilestoneDto[] = [
    {
      key: "shortlist_three_vendors",
      title: "Shortlist 3 verified vendors",
      description:
        "Compare pricing, MOQ terms, and track sample status inside your workspace.",
      completed: shortlistedCount >= 3,
      currentCount: Math.min(3, shortlistedCount),
      targetCount: 3,
      ctaHref: "/consultancy/dashboard/suppliers",
    },
    {
      key: "complete_first_module",
      title: "Complete your first learning module",
      description:
        "Finish every lesson in any unlocked business blueprint module.",
      completed: hasCompletedFirstModule,
      currentCount: hasCompletedFirstModule ? 1 : 0,
      targetCount: 1,
      ctaHref: "/consultancy/dashboard/learning",
    },
    {
      key: "book_first_advisory",
      title: "Book your first 1-on-1 advisory session",
      description:
        "Schedule a consultation slot using your included advisory credits.",
      completed: bookingsCount >= 1,
      currentCount: Math.min(1, bookingsCount),
      targetCount: 1,
      ctaHref: "/consultancy/dashboard/bookings",
    },
  ];

  // Contextual Upgrade Prompt strictly computed from actual DB totals & active entitlements
  const unlockedModulesCount = unlockedModules.length;
  const additionalVendorContacts = access.unlocked ? 0 : allActiveVendorsCount;
  const additionalModules = Math.max(
    0,
    allPublishedModules.length - unlockedModulesCount,
  );

  const higherPackages = packages.filter(
    (p) => !access.unlockedPackageIds.includes(p.id),
  );
  const upgradeTarget =
    higherPackages.find((p) => p.isFeatured) ??
    higherPackages[higherPackages.length - 1] ??
    null;

  const additionalAdvisoryCredits = upgradeTarget
    ? Math.max(
        0,
        upgradeTarget.consultationCredits - access.totalConsultationCredits,
      )
    : 0;

  const recommendedPackageDto: PackageDto | null = upgradeTarget
    ? {
        id: upgradeTarget.id,
        name: upgradeTarget.name,
        slug: upgradeTarget.slug,
        tagline: upgradeTarget.tagline,
        priceInr: Number(upgradeTarget.priceInr),
        validityDays: upgradeTarget.validityDays,
        featuresJson: Array.isArray(upgradeTarget.featuresJson)
          ? (upgradeTarget.featuresJson as string[])
          : [],
        consultationCredits: upgradeTarget.consultationCredits,
        liveClassQuota: upgradeTarget.liveClassQuota,
        sortOrder: upgradeTarget.sortOrder,
        isFeatured: upgradeTarget.isFeatured,
        isActive: upgradeTarget.isActive,
        moduleIds: upgradeTarget.packageModules.map((pm) => pm.moduleId),
      }
    : null;

  return {
    unlocked: access.unlocked,
    activePlanName: access.activeEnrollments[0]?.package.name ?? null,
    expiresAt: access.earliestExpiry,
    shortlistedCount,
    activeEnquiriesCount: leadsCount,
    completedLessonsCount,
    totalLessonsCount,
    availableAdvisoryCredits: Math.max(
      0,
      access.totalConsultationCredits - bookingsCount,
    ),
    roadmapCompleted: Boolean(latestAssessment?.isCompleted),
    milestones,
    upgradePrompt: {
      additionalVendorContacts,
      additionalModules,
      additionalAdvisoryCredits,
      recommendedPackage: recommendedPackageDto,
    },
  };
}

export async function listVendorShortlist(
  prisma: DbClient,
  userId: string,
): Promise<VendorShortlistItemDto[]> {
  const access = await getActiveEnrollmentAccess(prisma, userId);
  const rows = await prisma.vendorShortlist.findMany({
    where: { userId },
    include: { vendor: true },
    orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
  });

  return rows.map((row) => {
    const v = row.vendor;
    const vendorDto: VendorDirectoryItemDto | null = v
      ? {
          id: v.id,
          supplierName: v.supplierName,
          category: v.category,
          city: v.city,
          state: v.state,
          // Never expose private contact fields if enrollment expired/revoked!
          contactPerson: access.unlocked ? v.contactPerson : null,
          phone: access.unlocked ? v.phone : null,
          whatsappNumber: access.unlocked ? v.whatsappNumber : null,
          email: access.unlocked ? v.email : null,
          instagramHandle: access.unlocked ? v.instagramHandle : null,
          youtubeHandle: access.unlocked ? v.youtubeHandle : null,
          websiteUrl: access.unlocked ? v.websiteUrl : null,
          supplySpecialty: v.supplySpecialty,
          moqNotes: v.moqNotes,
          rating: v.rating,
          isVerified: v.isVerified,
          isActive: v.isActive,
        }
      : null;

    return {
      id: row.id,
      vendorId: row.vendorId,
      sampleStatus: row.sampleStatus as SampleStatus,
      quotedRate: row.quotedRate,
      privateNotes: row.privateNotes,
      isPinned: row.isPinned,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      vendor: vendorDto,
    };
  });
}

export async function upsertVendorShortlist(
  prisma: DbClient,
  userId: string,
  input: {
    vendorId: string;
    sampleStatus?: SampleStatus;
    quotedRate?: string | null;
    privateNotes?: string | null;
    isPinned?: boolean;
  },
): Promise<VendorShortlistItemDto | null> {
  const vendor = await prisma.supplierResource.findUnique({
    where: { id: input.vendorId },
  });
  if (!vendor) return null;

  await prisma.vendorShortlist.upsert({
    where: {
      userId_vendorId: { userId, vendorId: input.vendorId },
    },
    update: {
      ...(input.sampleStatus !== undefined
        ? { sampleStatus: input.sampleStatus }
        : {}),
      ...(input.quotedRate !== undefined
        ? { quotedRate: input.quotedRate }
        : {}),
      ...(input.privateNotes !== undefined
        ? { privateNotes: input.privateNotes }
        : {}),
      ...(input.isPinned !== undefined ? { isPinned: input.isPinned } : {}),
    },
    create: {
      userId,
      vendorId: input.vendorId,
      sampleStatus: input.sampleStatus ?? "not_requested",
      quotedRate: input.quotedRate ?? null,
      privateNotes: input.privateNotes ?? null,
      isPinned: input.isPinned ?? false,
    },
  });

  const all = await listVendorShortlist(prisma, userId);
  return all.find((x) => x.vendorId === input.vendorId) ?? null;
}

export async function exportShortlistCsv(
  prisma: DbClient,
  userId: string,
): Promise<string> {
  const items = await listVendorShortlist(prisma, userId);
  return toCsv(
    [
      "Supplier Name",
      "Category",
      "City",
      "Sample Status",
      "Quoted Rate",
      "Private Notes",
      "Phone",
      "WhatsApp",
    ],
    items.map((it) => [
      it.vendor?.supplierName ?? "",
      it.vendor?.category ?? "",
      it.vendor?.city ?? "",
      it.sampleStatus,
      it.quotedRate ?? "",
      it.privateNotes ?? "",
      it.vendor?.phone ?? "Locked",
      it.vendor?.whatsappNumber ?? "Locked",
    ]),
  );
}

export async function upsertBusinessAssessment(
  prisma: DbClient,
  input: {
    sessionToken?: string;
    businessType?: string;
    businessStage?: string;
    investmentBudget?: string;
    operationalJson?: Record<string, unknown>;
    selectedCategoryIdsJson?: string[];
    answersJson?: Record<string, unknown>;
    currentStep?: number;
    complete?: boolean;
  },
  userId?: string | null,
): Promise<BusinessAssessmentDto> {
  const token =
    input.sessionToken?.trim() ||
    (userId ? `user:${userId}` : `anon:${crypto.randomUUID()}`);

  const existing = userId
    ? await prisma.businessAssessment.findFirst({
        where: { OR: [{ userId }, { sessionToken: token }] },
        orderBy: { updatedAt: "desc" },
      })
    : await prisma.businessAssessment.findUnique({
        where: { sessionToken: token },
      });

  const nextCategoryIds =
    input.selectedCategoryIdsJson ??
    (Array.isArray(existing?.selectedCategoryIdsJson)
      ? (existing!.selectedCategoryIdsJson as string[])
      : []);

  const businessType =
    input.businessType ?? existing?.businessType ?? "Agarbatti & Dhoop";
  const businessStage =
    input.businessStage ?? existing?.businessStage ?? "New Launch";
  const investmentBudget =
    input.investmentBudget ??
    existing?.investmentBudget ??
    "Indicative Assessment";

  let roadmapJson: BusinessRoadmapDto | Record<string, unknown> =
    (existing?.roadmapJson as Record<string, unknown>) ?? {};

  if (input.complete) {
    roadmapJson = await generateRoadmapFromDb(prisma, {
      businessType,
      businessStage,
      investmentBudget,
      selectedCategoryIds: nextCategoryIds,
    });
  }

  const saved = existing
    ? await prisma.businessAssessment.update({
        where: { id: existing.id },
        data: {
          userId: userId ?? existing.userId,
          businessType,
          businessStage,
          investmentBudget,
          ...(input.operationalJson !== undefined
            ? {
                operationalJson: input.operationalJson as Prisma.InputJsonValue,
              }
            : {}),
          selectedCategoryIdsJson:
            nextCategoryIds as unknown as Prisma.InputJsonValue,
          ...(input.answersJson !== undefined
            ? { answersJson: input.answersJson as Prisma.InputJsonValue }
            : {}),
          roadmapJson: roadmapJson as unknown as Prisma.InputJsonValue,
          currentStep: input.currentStep ?? existing.currentStep,
          isCompleted: input.complete ? true : existing.isCompleted,
          completedAt: input.complete ? new Date() : existing.completedAt,
        },
      })
    : await prisma.businessAssessment.create({
        data: {
          userId: userId ?? null,
          sessionToken: token,
          businessType,
          businessStage,
          investmentBudget,
          operationalJson: (input.operationalJson ??
            {}) as Prisma.InputJsonValue,
          selectedCategoryIdsJson:
            nextCategoryIds as unknown as Prisma.InputJsonValue,
          answersJson: (input.answersJson ?? {}) as Prisma.InputJsonValue,
          roadmapJson: roadmapJson as unknown as Prisma.InputJsonValue,
          currentStep: input.currentStep ?? 1,
          isCompleted: Boolean(input.complete),
          completedAt: input.complete ? new Date() : null,
        },
      });

  return {
    id: saved.id,
    sessionToken: saved.sessionToken,
    businessType: saved.businessType,
    businessStage: saved.businessStage,
    investmentBudget: saved.investmentBudget,
    operationalJson: (saved.operationalJson as Record<string, unknown>) ?? {},
    selectedCategoryIdsJson: Array.isArray(saved.selectedCategoryIdsJson)
      ? (saved.selectedCategoryIdsJson as string[])
      : [],
    answersJson: (saved.answersJson as Record<string, unknown>) ?? {},
    roadmapJson:
      (saved.roadmapJson as BusinessRoadmapDto | Record<string, unknown>) ?? {},
    currentStep: saved.currentStep,
    isCompleted: saved.isCompleted,
    completedAt: saved.completedAt?.toISOString() ?? null,
    updatedAt: saved.updatedAt.toISOString(),
  };
}

async function generateRoadmapFromDb(
  prisma: DbClient,
  params: {
    businessType: string;
    businessStage: string;
    investmentBudget: string;
    selectedCategoryIds: string[];
  },
): Promise<BusinessRoadmapDto> {
  const [categories, vendors, modules] = await Promise.all([
    prisma.serviceCategory.findMany({
      where: { isActive: true, isVisible: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.supplierResource.findMany({
      where: { isActive: true, isVerified: true },
      select: { id: true, category: true },
    }),
    prisma.module.findMany({
      where: { isPublished: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const selectedSet = new Set(params.selectedCategoryIds);
  const chosenCats =
    selectedSet.size > 0
      ? categories.filter((c) => selectedSet.has(c.id))
      : categories.slice(0, 4);

  const recommendedCategories = chosenCats.map((c) => {
    const matchedVendors = vendors.filter(
      (v) => v.category.trim().toLowerCase() === c.name.trim().toLowerCase(),
    ).length;
    return {
      id: c.id,
      name: c.name,
      shortTag: c.shortTag ?? undefined,
      matchedVendors,
    };
  });

  return {
    businessType: params.businessType,
    businessStage: params.businessStage,
    investmentBudget: params.investmentBudget,
    indicativeBudgetNote:
      "Indicative guidance only based on configured vendor categories and typical MOQ requirements — no profit guarantees are implied.",
    recommendedCategories,
    recommendedModules: modules.slice(0, 4).map((m) => ({
      id: m.id,
      moduleNumber: m.moduleNumber,
      title: m.title,
      summary: m.summary,
    })),
    suggestedTasks: [
      {
        step: 1,
        title: "Verify raw material & fragrance samples",
        detail:
          "Request trial lots across your selected vendor categories and record quoted rates in your Vendor Shortlist.",
      },
      {
        step: 2,
        title: "Finalize packaging MOQs & compliance",
        detail:
          "Confirm pouch/box print cylinder terms and GS1/LMPC labeling requirements before mass production.",
      },
      {
        step: 3,
        title: "Schedule 1-on-1 sourcing review",
        detail:
          "Review landed freight, formulation dilution, and distribution strategy with our advisory desk.",
      },
    ],
    consultancySummary: `Tailored for ${params.businessType} (${params.businessStage}) across ${recommendedCategories.length} priority service categories.`,
  };
}

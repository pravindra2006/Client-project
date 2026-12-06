import {
  studioBlockSchema,
  type ConsultancyBootstrapData,
  type ConsultancyConfigSettings,
  type ConsultancyFormConfig,
  type ConsultancyPageStateDto,
  type ConsultancySection,
  type PageRevisionDto,
} from "@devashish/shared";
import { z } from "zod";
import type { DbClient } from "../../db/prisma";
import type { Prisma } from "../../generated/prisma/client";
import {
  DEFAULT_CONSULTANCY_CONFIG,
  mergeConsultancyConfig,
} from "../../lib/catalog";
import { listCategoriesWithVendorCounts } from "../service-catalog/service-catalog.service";

const blocksArraySchema = z.array(studioBlockSchema);

export async function ensureConsultancyPageInitialized(
  prisma: DbClient,
): Promise<ConsultancyPageStateDto> {
  const existing = await prisma.consultancyPage.findUnique({
    where: { slug: "consultancy" },
    include: { revisions: { orderBy: { version: "desc" } } },
  });

  if (existing) {
    return mapPageToDto(existing);
  }

  const settingRow = await prisma.siteSetting.findUnique({
    where: { key: "consultancy_config" },
  });
  const merged = mergeConsultancyConfig(settingRow?.valueJson);
  const initialBlocks =
    merged.sections ?? DEFAULT_CONSULTANCY_CONFIG.sections ?? [];
  const initialForm = merged.formConfig ??
    DEFAULT_CONSULTANCY_CONFIG.formConfig ?? { fields: [] };
  const initialMeta = {
    brandTitle: merged.brandTitle,
    benefitsHeading: merged.benefitsHeading,
    benefitsList: merged.benefitsList ?? [],
  };

  const created = await prisma.consultancyPage.create({
    data: {
      slug: "consultancy",
      title: "Agarbatti & Fragrance Business Consultancy",
      draftBlocksJson: initialBlocks as unknown as Prisma.InputJsonValue,
      draftFormJson: initialForm as unknown as Prisma.InputJsonValue,
      draftMetaJson: initialMeta as unknown as Prisma.InputJsonValue,
      draftVersion: 1,
    },
  });

  const rev = await prisma.pageRevision.create({
    data: {
      pageId: created.id,
      version: 1,
      blocksJson: initialBlocks as unknown as Prisma.InputJsonValue,
      formJson: initialForm as unknown as Prisma.InputJsonValue,
      metaJson: initialMeta as unknown as Prisma.InputJsonValue,
      changelog: "Initial live snapshot",
      status: "published",
    },
  });

  const updated = await prisma.consultancyPage.update({
    where: { id: created.id },
    data: { publishedRevisionId: rev.id },
    include: { revisions: { orderBy: { version: "desc" } } },
  });

  return mapPageToDto(updated);
}

function mapPageToDto(row: {
  id: string;
  slug: string;
  title: string;
  draftVersion: number;
  publishedRevisionId: string | null;
  draftBlocksJson: unknown;
  draftFormJson: unknown;
  draftMetaJson: unknown;
  revisions?: Array<{
    id: string;
    pageId: string;
    version: number;
    blocksJson: unknown;
    formJson: unknown;
    metaJson: unknown;
    changelog: string | null;
    status: string;
    publishedBy: string | null;
    publishedAt: Date;
  }>;
}): ConsultancyPageStateDto {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    draftVersion: row.draftVersion,
    publishedRevisionId: row.publishedRevisionId,
    draftBlocksJson: Array.isArray(row.draftBlocksJson)
      ? (row.draftBlocksJson as ConsultancySection[])
      : [],
    draftFormJson:
      row.draftFormJson && typeof row.draftFormJson === "object"
        ? (row.draftFormJson as ConsultancyFormConfig)
        : { fields: [] },
    draftMetaJson:
      row.draftMetaJson && typeof row.draftMetaJson === "object"
        ? (row.draftMetaJson as Record<string, unknown>)
        : {},
    revisions: (row.revisions ?? []).map(mapRevisionToDto),
  };
}

function mapRevisionToDto(r: {
  id: string;
  pageId: string;
  version: number;
  blocksJson: unknown;
  formJson: unknown;
  metaJson: unknown;
  changelog: string | null;
  status: string;
  publishedBy: string | null;
  publishedAt: Date;
}): PageRevisionDto {
  return {
    id: r.id,
    pageId: r.pageId,
    version: r.version,
    blocksJson: Array.isArray(r.blocksJson)
      ? (r.blocksJson as ConsultancySection[])
      : [],
    formJson:
      r.formJson && typeof r.formJson === "object"
        ? (r.formJson as ConsultancyFormConfig)
        : { fields: [] },
    metaJson:
      r.metaJson && typeof r.metaJson === "object"
        ? (r.metaJson as Record<string, unknown>)
        : {},
    changelog: r.changelog,
    status: r.status,
    publishedBy: r.publishedBy,
    publishedAt:
      r.publishedAt instanceof Date
        ? r.publishedAt.toISOString()
        : String(r.publishedAt),
  };
}

export async function saveConsultancyDraft(
  prisma: DbClient,
  input: {
    expectedDraftVersion?: number;
    blocksJson?: ConsultancySection[];
    formJson?: Record<string, unknown>;
    metaJson?: Record<string, unknown>;
  },
  actorId: string,
): Promise<
  | { ok: true; page: ConsultancyPageStateDto }
  | {
      ok: false;
      code: "VERSION_CONFLICT" | "VALIDATION_ERROR";
      message: string;
    }
> {
  const current = await ensureConsultancyPageInitialized(prisma);

  if (
    input.expectedDraftVersion !== undefined &&
    input.expectedDraftVersion !== current.draftVersion
  ) {
    return {
      ok: false,
      code: "VERSION_CONFLICT",
      message:
        "Another administrator saved a newer draft. Please reload before saving.",
    };
  }

  if (input.blocksJson !== undefined) {
    const valid = blocksArraySchema.safeParse(input.blocksJson);
    if (!valid.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message:
          valid.error.issues[0]?.message ?? "Invalid section block payload.",
      };
    }
  }

  const updated = await prisma.consultancyPage.update({
    where: { id: current.id },
    data: {
      ...(input.blocksJson !== undefined
        ? {
            draftBlocksJson:
              input.blocksJson as unknown as Prisma.InputJsonValue,
          }
        : {}),
      ...(input.formJson !== undefined
        ? { draftFormJson: input.formJson as unknown as Prisma.InputJsonValue }
        : {}),
      ...(input.metaJson !== undefined
        ? { draftMetaJson: input.metaJson as unknown as Prisma.InputJsonValue }
        : {}),
      draftVersion: current.draftVersion + 1,
      updatedBy: actorId,
    },
    include: { revisions: { orderBy: { version: "desc" } } },
  });

  return { ok: true, page: mapPageToDto(updated) };
}

export async function publishConsultancyDraft(
  prisma: DbClient,
  actorId: string,
  changelog?: string,
): Promise<{ page: ConsultancyPageStateDto; revision: PageRevisionDto }> {
  const current = await ensureConsultancyPageInitialized(prisma);
  const maxVersion = current.revisions.reduce(
    (max, r) => Math.max(max, r.version),
    0,
  );
  const nextVersion = maxVersion + 1;

  const revision = await prisma.pageRevision.create({
    data: {
      pageId: current.id,
      version: nextVersion,
      blocksJson: current.draftBlocksJson as unknown as Prisma.InputJsonValue,
      formJson: current.draftFormJson as unknown as Prisma.InputJsonValue,
      metaJson: current.draftMetaJson as unknown as Prisma.InputJsonValue,
      changelog: changelog?.trim() || `Published v${nextVersion}`,
      status: "published",
      publishedBy: actorId,
      publishedAt: new Date(),
    },
  });

  const updatedPage = await prisma.consultancyPage.update({
    where: { id: current.id },
    data: {
      publishedRevisionId: revision.id,
      updatedBy: actorId,
    },
    include: { revisions: { orderBy: { version: "desc" } } },
  });

  await syncPublishedSnapshotToSiteSetting(
    prisma,
    current.draftBlocksJson,
    current.draftFormJson,
    current.draftMetaJson,
    actorId,
  );

  return {
    page: mapPageToDto(updatedPage),
    revision: mapRevisionToDto(revision),
  };
}

export async function rollbackToRevision(
  prisma: DbClient,
  revisionId: string,
  actorId: string,
): Promise<ConsultancyPageStateDto | null> {
  const current = await ensureConsultancyPageInitialized(prisma);
  const target = current.revisions.find((r) => r.id === revisionId);
  if (!target) return null;

  const nextVersion =
    current.revisions.reduce((max, r) => Math.max(max, r.version), 0) + 1;

  const newRev = await prisma.pageRevision.create({
    data: {
      pageId: current.id,
      version: nextVersion,
      blocksJson: target.blocksJson as unknown as Prisma.InputJsonValue,
      formJson: target.formJson as unknown as Prisma.InputJsonValue,
      metaJson: target.metaJson as unknown as Prisma.InputJsonValue,
      changelog: `Rolled back to v${target.version}`,
      status: "published",
      publishedBy: actorId,
      publishedAt: new Date(),
    },
  });

  const updated = await prisma.consultancyPage.update({
    where: { id: current.id },
    data: {
      draftBlocksJson: target.blocksJson as unknown as Prisma.InputJsonValue,
      draftFormJson: target.formJson as unknown as Prisma.InputJsonValue,
      draftMetaJson: target.metaJson as unknown as Prisma.InputJsonValue,
      draftVersion: current.draftVersion + 1,
      publishedRevisionId: newRev.id,
      updatedBy: actorId,
    },
    include: { revisions: { orderBy: { version: "desc" } } },
  });

  await syncPublishedSnapshotToSiteSetting(
    prisma,
    target.blocksJson,
    target.formJson,
    target.metaJson,
    actorId,
  );

  return mapPageToDto(updated);
}

async function syncPublishedSnapshotToSiteSetting(
  prisma: DbClient,
  blocks: ConsultancySection[],
  formConfig: ConsultancyFormConfig,
  meta: Record<string, unknown>,
  actorId: string,
) {
  const existing = await prisma.siteSetting.findUnique({
    where: { key: "consultancy_config" },
  });
  const base = mergeConsultancyConfig(existing?.valueJson);
  const next: ConsultancyConfigSettings = {
    ...base,
    sections: blocks,
    formConfig,
    ...(typeof meta.brandTitle === "string"
      ? { brandTitle: meta.brandTitle }
      : {}),
    ...(typeof meta.benefitsHeading === "string"
      ? { benefitsHeading: meta.benefitsHeading }
      : {}),
    ...(Array.isArray(meta.benefitsList)
      ? { benefitsList: meta.benefitsList as string[] }
      : {}),
  };

  await prisma.siteSetting.upsert({
    where: { key: "consultancy_config" },
    update: {
      groupName: "consultancy",
      valueJson: next as unknown as Prisma.InputJsonValue,
      updatedBy: actorId,
    },
    create: {
      key: "consultancy_config",
      groupName: "consultancy",
      valueJson: next as unknown as Prisma.InputJsonValue,
      updatedBy: actorId,
    },
  });
}

export async function getPublishedBootstrapData(
  prisma: DbClient,
  options: { previewDraft?: boolean; isAdmin?: boolean } = {},
): Promise<ConsultancyBootstrapData> {
  const [page, categories, packages, activeVendors] = await Promise.all([
    ensureConsultancyPageInitialized(prisma),
    listCategoriesWithVendorCounts(prisma),
    prisma.package.findMany({
      where: { isActive: true },
      include: { packageModules: { select: { moduleId: true } } },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.supplierResource.findMany({
      where: {
        isActive: true,
        isVerified: true,
        verificationStatus: "verified",
        displayApproved: true,
      },
      select: { id: true, city: true },
    }),
  ]);

  const useDraft = Boolean(options.previewDraft && options.isAdmin);
  const publishedRev =
    page.revisions.find((r) => r.id === page.publishedRevisionId) ??
    page.revisions[0] ??
    null;

  const sections = useDraft
    ? page.draftBlocksJson
    : (publishedRev?.blocksJson ?? page.draftBlocksJson);
  const formConfig = useDraft
    ? page.draftFormJson
    : (publishedRev?.formJson ?? page.draftFormJson);
  const meta = useDraft
    ? page.draftMetaJson
    : (publishedRev?.metaJson ?? page.draftMetaJson);

  const cities = Array.from(
    new Set(
      activeVendors.map((v) => v.city).filter((c): c is string => Boolean(c)),
    ),
  ).sort();

  return {
    publishedVersion: publishedRev?.version ?? 1,
    publishedAt: publishedRev?.publishedAt ?? null,
    isPreviewDraft: useDraft,
    sections: [...sections]
      .filter((s) => s.isVisible !== false)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    categories,
    formConfig,
    packages: packages.map((pkg) => ({
      id: pkg.id,
      name: pkg.name,
      slug: pkg.slug,
      tagline: pkg.tagline,
      priceInr: Number(pkg.priceInr),
      validityDays: pkg.validityDays,
      featuresJson: Array.isArray(pkg.featuresJson)
        ? (pkg.featuresJson as string[])
        : [],
      consultationCredits: pkg.consultationCredits,
      liveClassQuota: pkg.liveClassQuota,
      sortOrder: pkg.sortOrder,
      isFeatured: pkg.isFeatured,
      isActive: pkg.isActive,
      moduleIds: pkg.packageModules.map((pm) => pm.moduleId),
    })),
    totalVerifiedVendors: activeVendors.length,
    cities,
    benefitsHeading:
      typeof meta.benefitsHeading === "string"
        ? meta.benefitsHeading
        : (DEFAULT_CONSULTANCY_CONFIG.benefitsHeading ??
          "Included With Active Membership"),
    benefitsList: Array.isArray(meta.benefitsList)
      ? (meta.benefitsList as string[])
      : (DEFAULT_CONSULTANCY_CONFIG.benefitsList ?? []),
  };
}

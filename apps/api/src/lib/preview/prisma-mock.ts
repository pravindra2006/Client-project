import type { DbClient } from "../../db/prisma";
import type { PreviewRow } from "../../types";
import { getPreviewStore } from "./seed-state";

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() - b.getTime();
  }
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") {
    return Number(a) - Number(b);
  }
  return String(a).localeCompare(String(b));
}

function matchesCondition(value: unknown, cond: unknown): boolean {
  if (cond === undefined) return true;
  if (
    cond === null ||
    typeof cond !== "object" ||
    cond instanceof Date ||
    Array.isArray(cond)
  ) {
    if (value instanceof Date && cond instanceof Date) {
      return value.getTime() === cond.getTime();
    }
    return value === cond;
  }

  const c = cond as Record<string, unknown>;
  if ("in" in c && Array.isArray(c.in)) {
    return c.in.includes(value);
  }
  if ("not" in c && Object.keys(c).length === 1) {
    return !matchesCondition(value, c.not);
  }
  const hasRange = "gt" in c || "gte" in c || "lt" in c || "lte" in c;
  if (hasRange) {
    if (value === null || value === undefined) return false;
    if ("gt" in c && !(compareValues(value, c.gt) > 0)) return false;
    if ("gte" in c && !(compareValues(value, c.gte) >= 0)) return false;
    if ("lt" in c && !(compareValues(value, c.lt) < 0)) return false;
    if ("lte" in c && !(compareValues(value, c.lte) <= 0)) return false;
    return true;
  }
  if ("equals" in c) {
    if (c.mode === "insensitive") {
      return (
        String(value ?? "").toLowerCase() ===
        String(c.equals ?? "").toLowerCase()
      );
    }
    return value === c.equals;
  }
  if ("contains" in c) {
    const needle = String(c.contains ?? "");
    const hay = String(value ?? "");
    return c.mode === "insensitive"
      ? hay.toLowerCase().includes(needle.toLowerCase())
      : hay.includes(needle);
  }
  if ("has" in c && Array.isArray(value)) {
    return value.includes(c.has);
  }
  return value === cond;
}

/** Expands Prisma compound unique keys (e.g. `userId_lessonId`) into flat field matches. */
function normalizeWhere(
  where?: Record<string, unknown>,
): Record<string, unknown> | undefined {
  if (!where) return undefined;
  const flat: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(where)) {
    if (
      key.includes("_") &&
      val !== null &&
      typeof val === "object" &&
      !(val instanceof Date) &&
      !Array.isArray(val) &&
      !("in" in val) &&
      !("gt" in val) &&
      !("gte" in val) &&
      !("lt" in val) &&
      !("equals" in val) &&
      !("contains" in val) &&
      !("has" in val)
    ) {
      Object.assign(flat, val as Record<string, unknown>);
    } else {
      flat[key] = val;
    }
  }
  return flat;
}

/** Applies Prisma atomic number operators (`{ increment: n }` etc.) to a row. */
function applyUpdateData(row: PreviewRow, data: PreviewRow): PreviewRow {
  const next: PreviewRow = { ...row };
  for (const [key, val] of Object.entries(data)) {
    if (
      val &&
      typeof val === "object" &&
      !Array.isArray(val) &&
      !(val instanceof Date)
    ) {
      const op = val as Record<string, unknown>;
      const current = Number(row[key] ?? 0);
      if (typeof op.increment === "number") {
        next[key] = current + op.increment;
        continue;
      }
      if (typeof op.decrement === "number") {
        next[key] = current - op.decrement;
        continue;
      }
      if ("set" in op) {
        next[key] = op.set as PreviewRow[string];
        continue;
      }
    }
    next[key] = val as PreviewRow[string];
  }
  return next;
}

type RelationMap = Record<string, (row: PreviewRow) => PreviewRow[]>;

function matchesWhere(
  row: PreviewRow,
  where?: Record<string, unknown>,
  relations?: RelationMap,
): boolean {
  const normalized = normalizeWhere(where);
  if (!normalized) return true;
  for (const [key, cond] of Object.entries(normalized)) {
    if (cond === undefined) continue;
    if (key === "OR" && Array.isArray(cond)) {
      const ok = cond.some((sub) =>
        matchesWhere(row, sub as Record<string, unknown>, relations),
      );
      if (!ok) return false;
      continue;
    }
    if (
      relations &&
      key in relations &&
      cond !== null &&
      typeof cond === "object" &&
      !Array.isArray(cond)
    ) {
      const rel = relations[key]!(row);
      const rc = cond as Record<string, unknown>;
      if ("none" in rc) {
        if (
          rel.some((r) => matchesWhere(r, rc.none as Record<string, unknown>))
        ) {
          return false;
        }
        continue;
      }
      if ("some" in rc) {
        if (
          !rel.some((r) => matchesWhere(r, rc.some as Record<string, unknown>))
        ) {
          return false;
        }
        continue;
      }
      if ("every" in rc) {
        if (
          !rel.every((r) =>
            matchesWhere(r, rc.every as Record<string, unknown>),
          )
        ) {
          return false;
        }
        continue;
      }
    }
    if (!matchesCondition(row[key], cond)) return false;
  }
  return true;
}

function sortRows<T extends PreviewRow>(
  rows: T[],
  orderBy?:
    Record<string, "asc" | "desc"> | Array<Record<string, "asc" | "desc">>,
): T[] {
  if (!orderBy) return rows;
  const specs = Array.isArray(orderBy) ? orderBy : [orderBy];
  return [...rows].sort((a, b) => {
    for (const spec of specs) {
      for (const [field, dir] of Object.entries(spec)) {
        const cmp = compareValues(a[field], b[field]);
        if (cmp !== 0) return dir === "desc" ? -cmp : cmp;
      }
    }
    return 0;
  });
}

function projectRow(
  row: PreviewRow,
  args?: {
    select?: Record<string, boolean>;
    include?: Record<string, unknown>;
  },
  enrich?: (r: PreviewRow, include?: Record<string, unknown>) => PreviewRow,
): PreviewRow {
  const enriched = enrich ? enrich({ ...row }, args?.include) : { ...row };
  if (args?.select) {
    const out: PreviewRow = {};
    for (const [k, enabled] of Object.entries(args.select)) {
      if (enabled) out[k] = enriched[k];
    }
    return out;
  }
  return enriched;
}

function createDelegate(
  getRows: () => PreviewRow[],
  setRows: (next: PreviewRow[]) => void,
  opts?: {
    defaults?: () => PreviewRow;
    enrich?: (r: PreviewRow, include?: Record<string, unknown>) => PreviewRow;
    relations?: RelationMap;
    uniqueFields?: string[];
  },
) {
  return {
    async findMany(args?: {
      where?: Record<string, unknown>;
      orderBy?:
        Record<string, "asc" | "desc"> | Array<Record<string, "asc" | "desc">>;
      skip?: number;
      take?: number;
      select?: Record<string, boolean>;
      include?: Record<string, unknown>;
    }) {
      let rows = getRows().filter((r) =>
        matchesWhere(r, args?.where, opts?.relations),
      );
      rows = sortRows(rows, args?.orderBy);
      const start = args?.skip ?? 0;
      const end = args?.take !== undefined ? start + args.take : undefined;
      return rows
        .slice(start, end)
        .map((r) => projectRow(r, args, opts?.enrich));
    },

    async findFirst(args?: {
      where?: Record<string, unknown>;
      orderBy?: Record<string, "asc" | "desc">;
      select?: Record<string, boolean>;
      include?: Record<string, unknown>;
    }) {
      let rows = getRows().filter((r) =>
        matchesWhere(r, args?.where, opts?.relations),
      );
      rows = sortRows(rows, args?.orderBy);
      const first = rows[0];
      return first ? projectRow(first, args, opts?.enrich) : null;
    },

    async findUnique(args: {
      where: Record<string, unknown>;
      select?: Record<string, boolean>;
      include?: Record<string, unknown>;
    }) {
      const found = getRows().find((r) =>
        matchesWhere(r, args.where, opts?.relations),
      );
      return found ? projectRow(found, args, opts?.enrich) : null;
    },

    async count(args?: { where?: Record<string, unknown> }) {
      return getRows().filter((r) =>
        matchesWhere(r, args?.where, opts?.relations),
      ).length;
    },

    async create(args: {
      data: PreviewRow;
      select?: Record<string, boolean>;
      include?: Record<string, unknown>;
    }) {
      const now = new Date();
      const row: PreviewRow = {
        id: crypto.randomUUID(),
        ...(opts?.defaults ? opts.defaults() : {}),
        ...args.data,
        createdAt: args.data.createdAt ?? now,
        updatedAt: args.data.updatedAt ?? now,
      };
      if (opts?.uniqueFields) {
        const existing = getRows();
        for (const field of opts.uniqueFields) {
          if (
            row[field] !== undefined &&
            row[field] !== null &&
            existing.some((r) => r[field] === row[field])
          ) {
            const err = new Error(
              `Unique constraint failed on ${field}`,
            ) as Error & { code?: string };
            err.code = "P2002";
            throw err;
          }
        }
      }
      setRows([...getRows(), row]);
      return projectRow(row, args, opts?.enrich);
    },

    async createMany(args: { data: PreviewRow[] }) {
      const now = new Date();
      const next = [...getRows()];
      for (const item of args.data) {
        next.push({
          id: crypto.randomUUID(),
          ...(opts?.defaults ? opts.defaults() : {}),
          ...item,
          createdAt: item.createdAt ?? now,
          updatedAt: item.updatedAt ?? now,
        });
      }
      setRows(next);
      return { count: args.data.length };
    },

    async update(args: {
      where: Record<string, unknown>;
      data: PreviewRow;
      select?: Record<string, boolean>;
      include?: Record<string, unknown>;
    }) {
      const rows = getRows();
      const idx = rows.findIndex((r) => matchesWhere(r, args.where));
      if (idx === -1) {
        throw new Error("Preview record not found for update.");
      }
      const updated: PreviewRow = {
        ...applyUpdateData(rows[idx] as PreviewRow, args.data),
        updatedAt: new Date(),
      };
      const copy = [...rows];
      copy[idx] = updated;
      setRows(copy);
      return projectRow(updated, args, opts?.enrich);
    },

    async updateMany(args: {
      where?: Record<string, unknown>;
      data: PreviewRow;
    }) {
      let count = 0;
      const copy = getRows().map((row) => {
        if (matchesWhere(row, args.where)) {
          count += 1;
          return { ...applyUpdateData(row, args.data), updatedAt: new Date() };
        }
        return row;
      });
      setRows(copy);
      return { count };
    },

    async upsert(args: {
      where: Record<string, unknown>;
      update: PreviewRow;
      create: PreviewRow;
      select?: Record<string, boolean>;
      include?: Record<string, unknown>;
    }) {
      const rows = getRows();
      const idx = rows.findIndex((r) => matchesWhere(r, args.where));
      if (idx !== -1) {
        const updated: PreviewRow = {
          ...rows[idx],
          ...args.update,
          updatedAt: new Date(),
        };
        const copy = [...rows];
        copy[idx] = updated;
        setRows(copy);
        return projectRow(updated, args, opts?.enrich);
      }
      const now = new Date();
      const created: PreviewRow = {
        id: crypto.randomUUID(),
        ...(opts?.defaults ? opts.defaults() : {}),
        ...args.create,
        createdAt: now,
        updatedAt: now,
      };
      setRows([...rows, created]);
      return projectRow(created, args, opts?.enrich);
    },

    async delete(args: { where: Record<string, unknown> }) {
      const rows = getRows();
      const idx = rows.findIndex((r) => matchesWhere(r, args.where));
      if (idx === -1) {
        throw new Error("Preview record not found for delete.");
      }
      const removed = rows[idx];
      setRows([...rows.slice(0, idx), ...rows.slice(idx + 1)]);
      return removed;
    },

    async deleteMany(args?: { where?: Record<string, unknown> }) {
      const rows = getRows();
      const kept = rows.filter((r) => !matchesWhere(r, args?.where));
      setRows(kept);
      return { count: rows.length - kept.length };
    },
  };
}

/**
 * Returns a local in-memory Prisma-compatible proxy for admin & public routes
 * when running in explicit `LOCAL_PREVIEW_MODE=true` without a Neon `DATABASE_URL`.
 */
export function getPreviewPrismaClient(): DbClient {
  const s = getPreviewStore();

  const client = {
    siteSetting: createDelegate(
      () => s.siteSettings,
      (v) => {
        s.siteSettings = v;
      },
    ),
    homepageSection: createDelegate(
      () => s.homepageSections,
      (v) => {
        s.homepageSections = v;
      },
    ),
    navigationItem: createDelegate(
      () => s.navigationItems,
      (v) => {
        s.navigationItems = v;
      },
    ),
    cmsPage: createDelegate(
      () => s.cmsPages,
      (v) => {
        s.cmsPages = v;
      },
    ),
    testimonial: createDelegate(
      () => s.testimonials,
      (v) => {
        s.testimonials = v;
      },
    ),
    galleryItem: createDelegate(
      () => s.galleryItems,
      (v) => {
        s.galleryItems = v;
      },
    ),
    category: createDelegate(
      () => s.categories,
      (v) => {
        s.categories = v;
      },
      { defaults: () => ({ parentId: null, isActive: true, sortOrder: 0 }) },
    ),
    product: createDelegate(
      () => s.products,
      (v) => {
        s.products = v;
      },
      {
        defaults: () => ({
          industries: [],
          packagingSizes: [],
          specificationsJson: {},
          imagesJson: [],
          showPrice: false,
          isFeatured: false,
          status: "published",
        }),
        enrich: (row, include) => {
          if (include?.category) {
            return {
              ...row,
              category:
                s.categories.find((c) => c.id === row.categoryId) ?? null,
            };
          }
          return row;
        },
      },
    ),
    package: createDelegate(
      () => s.packages,
      (v) => {
        s.packages = v;
      },
      {
        enrich: (row, include) => {
          if (include?.packageModules) {
            return {
              ...row,
              packageModules: s.packageModules.filter(
                (pm) => pm.packageId === row.id,
              ),
            };
          }
          return row;
        },
      },
    ),
    packageModule: createDelegate(
      () => s.packageModules,
      (v) => {
        s.packageModules = v;
      },
    ),
    module: createDelegate(
      () => s.modules,
      (v) => {
        s.modules = v;
      },
    ),
    lesson: createDelegate(
      () => s.lessons,
      (v) => {
        s.lessons = v;
      },
      {
        enrich: (row, include) => {
          if (!include) return row;
          const next = { ...row };
          if (include.resources) {
            next.resources = s.lessonResources.filter(
              (r) => r.lessonId === row.id,
            );
          }
          if (include.module) {
            next.module = s.modules.find((m) => m.id === row.moduleId) ?? null;
          }
          return next;
        },
      },
    ),
    lessonResource: createDelegate(
      () => s.lessonResources,
      (v) => {
        s.lessonResources = v;
      },
    ),
    supplierResource: createDelegate(
      () => s.supplierResources,
      (v) => {
        s.supplierResources = v;
      },
      {
        enrich: (row, include) => {
          if (!include) return row;
          const next = { ...row };
          if (include.vendorCategories) {
            next.vendorCategories = s.vendorCategoryRelations
              .filter((rel) => rel.vendorId === row.id)
              .map((rel) => ({
                ...rel,
                category:
                  s.serviceCategories.find((c) => c.id === rel.categoryId) ??
                  null,
              }));
          }
          return next;
        },
      },
    ),
    liveClass: createDelegate(
      () => s.liveClasses,
      (v) => {
        s.liveClasses = v;
      },
    ),
    consultationBooking: createDelegate(
      () => s.consultationBookings,
      (v) => {
        s.consultationBookings = v;
      },
    ),
    user: createDelegate(
      () => s.users,
      (v) => {
        s.users = v;
      },
      {
        defaults: () => ({ planReminderSentAt: null }),
        relations: {
          enrollments: (row) =>
            s.enrollments.filter((e) => e.userId === row.id),
          payments: (row) => s.payments.filter((p) => p.userId === row.id),
        },
      },
    ),
    enrollment: createDelegate(
      () => s.enrollments,
      (v) => {
        s.enrollments = v;
      },
      {
        enrich: (row, include) => {
          if (include?.package) {
            return {
              ...row,
              package: s.packages.find((p) => p.id === row.packageId) ?? null,
            };
          }
          return row;
        },
      },
    ),
    learningProgress: createDelegate(
      () => s.learningProgress,
      (v) => {
        s.learningProgress = v;
      },
    ),
    payment: createDelegate(
      () => s.payments,
      (v) => {
        s.payments = v;
      },
      {
        enrich: (row, include) => {
          if (!include) return row;
          const next = { ...row };
          if (include.package) {
            next.package =
              s.packages.find((p) => p.id === row.packageId) ?? null;
          }
          if (include.user) {
            next.user = s.users.find((u) => u.id === row.userId) ?? null;
          }
          return next;
        },
      },
    ),
    coupon: createDelegate(
      () => s.coupons,
      (v) => {
        s.coupons = v;
      },
      {
        uniqueFields: ["code"],
        defaults: () => ({
          description: null,
          assignedUserId: null,
          packageId: null,
          maxRedemptions: 1,
          redemptionCount: 0,
          expiresAt: null,
          isActive: true,
          emailSentAt: null,
          createdBy: null,
        }),
        enrich: (row, include) => {
          if (!include) return row;
          const next = { ...row };
          if (include.assignedUser) {
            next.assignedUser =
              s.users.find((u) => u.id === row.assignedUserId) ?? null;
          }
          if (include.package) {
            next.package =
              s.packages.find((p) => p.id === row.packageId) ?? null;
          }
          return next;
        },
      },
    ),
    webhookEvent: createDelegate(
      () => s.webhookEvents,
      (v) => {
        s.webhookEvents = v;
      },
    ),
    enquiry: createDelegate(
      () => s.enquiries,
      (v) => {
        s.enquiries = v;
      },
    ),
    activityLog: createDelegate(
      () => s.activityLogs,
      (v) => {
        s.activityLogs = v;
      },
    ),
    organization: createDelegate(
      () => s.organizations,
      (v) => {
        s.organizations = v;
      },
    ),
    organizationMember: createDelegate(
      () => s.organizationMembers,
      (v) => {
        s.organizationMembers = v;
      },
    ),
    serviceCategory: createDelegate(
      () => s.serviceCategories,
      (v) => {
        s.serviceCategories = v;
      },
    ),
    service: createDelegate(
      () => s.services,
      (v) => {
        s.services = v;
      },
    ),
    vendorCategoryRelation: createDelegate(
      () => s.vendorCategoryRelations,
      (v) => {
        s.vendorCategoryRelations = v;
      },
    ),
    consultancyPage: createDelegate(
      () => s.consultancyPages,
      (v) => {
        s.consultancyPages = v;
      },
      {
        enrich: (row, include) => {
          if (include?.revisions) {
            return {
              ...row,
              revisions: sortRows(
                s.pageRevisions.filter((r) => r.pageId === row.id),
                { version: "desc" },
              ),
            };
          }
          return row;
        },
      },
    ),
    pageRevision: createDelegate(
      () => s.pageRevisions,
      (v) => {
        s.pageRevisions = v;
      },
    ),
    consultancyLead: createDelegate(
      () => s.consultancyLeads,
      (v) => {
        s.consultancyLeads = v;
      },
      {
        enrich: (row, include) => {
          if (!include) return row;
          const next = { ...row };
          if (include.selections) {
            next.selections = s.leadServiceSelections.filter(
              (sel) => sel.leadId === row.id,
            );
          }
          if (include.answers) {
            next.answers = s.leadAnswers.filter((a) => a.leadId === row.id);
          }
          if (include.statusHistory) {
            next.statusHistory = sortRows(
              s.leadStatusHistory.filter((h) => h.leadId === row.id),
              { createdAt: "desc" },
            );
          }
          if (include.quotations) {
            next.quotations = s.quotations
              .filter((q) => q.leadId === row.id)
              .map((q) => ({
                ...q,
                items: sortRows(
                  s.quotationItems.filter((it) => it.quotationId === q.id),
                  { sortOrder: "asc" },
                ),
              }));
          }
          return next;
        },
      },
    ),
    leadServiceSelection: createDelegate(
      () => s.leadServiceSelections,
      (v) => {
        s.leadServiceSelections = v;
      },
    ),
    leadAnswer: createDelegate(
      () => s.leadAnswers,
      (v) => {
        s.leadAnswers = v;
      },
    ),
    leadStatusHistory: createDelegate(
      () => s.leadStatusHistory,
      (v) => {
        s.leadStatusHistory = v;
      },
    ),
    quotation: createDelegate(
      () => s.quotations,
      (v) => {
        s.quotations = v;
      },
      {
        enrich: (row, include) => {
          if (include?.items) {
            return {
              ...row,
              items: sortRows(
                s.quotationItems.filter((it) => it.quotationId === row.id),
                { sortOrder: "asc" },
              ),
            };
          }
          return row;
        },
      },
    ),
    quotationItem: createDelegate(
      () => s.quotationItems,
      (v) => {
        s.quotationItems = v;
      },
    ),
    vendorShortlist: createDelegate(
      () => s.vendorShortlists,
      (v) => {
        s.vendorShortlists = v;
      },
      {
        enrich: (row, include) => {
          if (include?.vendor) {
            return {
              ...row,
              vendor:
                s.supplierResources.find((v) => v.id === row.vendorId) ?? null,
            };
          }
          return row;
        },
      },
    ),
    businessAssessment: createDelegate(
      () => s.businessAssessments,
      (v) => {
        s.businessAssessments = v;
      },
    ),
    analyticsEvent: createDelegate(
      () => s.analyticsEvents,
      (v) => {
        s.analyticsEvents = v;
      },
    ),
    async $transaction<T>(
      arg: ((tx: DbClient) => Promise<T>) | Array<Promise<unknown>>,
    ): Promise<T | unknown[]> {
      if (Array.isArray(arg)) {
        return Promise.all(arg);
      }
      return arg(client as unknown as DbClient);
    },
  };

  return client as unknown as DbClient;
}

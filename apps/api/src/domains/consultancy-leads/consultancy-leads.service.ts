import type {
  ConsultancyLeadDto,
  LeadPipelineStatus,
  QuotationDto,
  WhatsappTemplateItem,
} from "@devashish/shared";
import type { DbClient } from "../../db/prisma";
import type { Prisma } from "../../generated/prisma/client";

export const DEFAULT_WHATSAPP_TEMPLATES: WhatsappTemplateItem[] = [
  {
    id: "tpl-ack",
    key: "acknowledgement",
    label: "Initial Acknowledgement",
    messageTemplate:
      "Namaste {{name}}, thank you for contacting Devashish Perfumery House Consultancy (Ref: {{ref}}). We received your request for {{services}} in {{city}}. Our advisor will connect with you shortly.",
  },
  {
    id: "tpl-followup",
    key: "followup",
    label: "Follow-Up Reminder",
    messageTemplate:
      "Namaste {{name}}, following up on your consultancy request ({{ref}}) for {{services}}. Let us know a good time for a quick 10-minute call today.",
  },
  {
    id: "tpl-quote",
    key: "quote_ready",
    label: "Quote Ready",
    messageTemplate:
      "Namaste {{name}}, your custom quotation for {{services}} (Ref: {{ref}}) is ready. Please share if you'd like us to send the breakdown or walk through it on call.",
  },
  {
    id: "tpl-meeting",
    key: "meeting_reminder",
    label: "Meeting Reminder",
    messageTemplate:
      "Namaste {{name}}, gentle reminder for your upcoming 1-on-1 business advisory call with Devashish Perfumery House (Ref: {{ref}}).",
  },
  {
    id: "tpl-missing",
    key: "missing_details",
    label: "Request Missing Details",
    messageTemplate:
      "Namaste {{name}}, to match the best verified vendors for {{services}} ({{ref}}), please share your target monthly batch quantity and preferred city/state.",
  },
];

function makeReferenceCode(prefix: string): string {
  const rand = crypto.randomUUID().slice(0, 6).toUpperCase();
  return `${prefix}-${rand}`;
}

export async function createConsultancyLead(
  prisma: DbClient,
  input: {
    name: string;
    companyName?: string;
    phone: string;
    email?: string;
    city?: string;
    businessStage?: string;
    budgetRange?: string;
    sourceTrack?: "quote" | "navigator" | "package_match";
    selectedCategoryIds: string[];
    selectedCategoryNames: string[];
    answers: Array<{
      fieldKey: string;
      fieldLabel: string;
      fieldType: string;
      valueJson?: unknown;
    }>;
  },
  userId?: string | null,
): Promise<ConsultancyLeadDto> {
  const referenceCode = makeReferenceCode("DPH-L");
  const leadId = crypto.randomUUID();
  const categories = await prisma.serviceCategory.findMany();
  const catById = new Map(categories.map((c) => [c.id, c]));

  const selectionRows: Array<{
    leadId: string;
    categoryId: string | null;
    categoryName: string;
  }> = [];
  const seenCat = new Set<string>();

  for (const cid of input.selectedCategoryIds) {
    const cat = catById.get(cid);
    const name = cat?.shortTag || cat?.name || cid;
    if (!seenCat.has(name.toLowerCase())) {
      seenCat.add(name.toLowerCase());
      selectionRows.push({
        leadId,
        categoryId: cat ? cat.id : null,
        categoryName: name,
      });
    }
  }
  for (const cname of input.selectedCategoryNames) {
    const clean = cname.trim();
    if (!clean || seenCat.has(clean.toLowerCase())) continue;
    seenCat.add(clean.toLowerCase());
    const matched = categories.find(
      (c) =>
        c.name.toLowerCase() === clean.toLowerCase() ||
        (c.shortTag && c.shortTag.toLowerCase() === clean.toLowerCase()),
    );
    selectionRows.push({
      leadId,
      categoryId: matched ? matched.id : null,
      categoryName: clean,
    });
  }

  const trimmedName = input.name.trim();
  const trimmedCompany = input.companyName?.trim() ?? "";
  const trimmedPhone = input.phone.trim();
  const trimmedEmail = input.email?.trim() || null;
  const trimmedCity = input.city?.trim() || null;
  const trimmedStage = input.businessStage?.trim() || null;
  const trimmedBudget = input.budgetRange?.trim() || null;
  const sourceTrack = input.sourceTrack ?? "quote";

  // Note: on D1 Prisma runs these statements sequentially, NOT atomically.
  // The parent lead is written first so a partial failure never orphans rows.
  await prisma.$transaction([
    prisma.consultancyLead.create({
      data: {
        id: leadId,
        referenceCode,
        userId: userId ?? null,
        name: trimmedName,
        companyName: trimmedCompany,
        phone: trimmedPhone,
        whatsapp: trimmedPhone,
        email: trimmedEmail,
        city: trimmedCity,
        businessStage: trimmedStage,
        budgetRange: trimmedBudget,
        sourceTrack,
        status: "new",
      },
    }),
    ...(selectionRows.length > 0
      ? [prisma.leadServiceSelection.createMany({ data: selectionRows })]
      : []),
    ...(input.answers.length > 0
      ? [
          prisma.leadAnswer.createMany({
            data: input.answers.map((a) => ({
              leadId,
              fieldKey: a.fieldKey,
              fieldLabel: a.fieldLabel,
              fieldType: a.fieldType,
              valueJson: (a.valueJson ?? null) as Prisma.InputJsonValue,
            })),
          }),
        ]
      : []),
    prisma.leadStatusHistory.create({
      data: {
        leadId,
        fromStatus: null,
        toStatus: "new",
        changedBy: userId ?? "visitor",
        note: `Submitted via ${sourceTrack}`,
      },
    }),
    // Backward compatibility: also mirror into Enquiries ledger for legacy admin view
    prisma.enquiry.create({
      data: {
        name: trimmedName,
        companyName: trimmedCompany || `${trimmedName} (Consultancy)`,
        businessType: trimmedStage || "Consultancy Request",
        email: trimmedEmail || "consultancy-lead@noemail.local",
        phone: trimmedPhone,
        whatsapp: trimmedPhone,
        city: trimmedCity,
        productsJson: input.answers as unknown as Prisma.InputJsonValue,
        quantityReq: `${selectionRows.length} services`,
        message: `Ref: ${referenceCode} | Services: ${selectionRows.map((s) => s.categoryName).join(", ")}`,
        sourcePage: "/consultancy",
        status: "new",
      },
    }),
  ]);

  const full = await prisma.consultancyLead.findUnique({
    where: { id: leadId },
    include: {
      selections: true,
      answers: true,
      statusHistory: { orderBy: { createdAt: "desc" } },
      quotations: { include: { items: true } },
    },
  });

  return mapLeadToDto(full!);
}

export async function listConsultancyLeads(
  prisma: DbClient,
  filters: {
    status?: string;
    city?: string;
    q?: string;
    userId?: string;
    limit?: number;
  } = {},
): Promise<ConsultancyLeadDto[]> {
  const rows = await prisma.consultancyLead.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.city ? { city: filters.city } : {}),
      ...(filters.userId ? { userId: filters.userId } : {}),
    },
    include: {
      selections: true,
      answers: true,
      statusHistory: { orderBy: { createdAt: "desc" } },
      quotations: { include: { items: { orderBy: { sortOrder: "asc" } } } },
    },
    orderBy: { createdAt: "desc" },
    take: filters.limit ?? 100,
  });

  const mapped = rows.map(mapLeadToDto);
  if (!filters.q?.trim()) return mapped;

  const q = filters.q.toLowerCase();
  return mapped.filter(
    (l) =>
      l.name.toLowerCase().includes(q) ||
      l.referenceCode.toLowerCase().includes(q) ||
      l.phone.toLowerCase().includes(q) ||
      (l.city ?? "").toLowerCase().includes(q) ||
      l.selections.some((s) => s.categoryName.toLowerCase().includes(q)),
  );
}

export async function updateLeadPipelineStage(
  prisma: DbClient,
  leadId: string,
  status: LeadPipelineStatus,
  actorId: string,
  note?: string,
): Promise<ConsultancyLeadDto | null> {
  const existing = await prisma.consultancyLead.findUnique({
    where: { id: leadId },
  });
  if (!existing) return null;

  await prisma.$transaction([
    prisma.consultancyLead.update({
      where: { id: leadId },
      data: { status },
    }),
    prisma.leadStatusHistory.create({
      data: {
        leadId,
        fromStatus: existing.status,
        toStatus: status,
        changedBy: actorId,
        note: note?.trim() || null,
      },
    }),
  ]);

  const updated = await prisma.consultancyLead.findUnique({
    where: { id: leadId },
    include: {
      selections: true,
      answers: true,
      statusHistory: { orderBy: { createdAt: "desc" } },
      quotations: { include: { items: { orderBy: { sortOrder: "asc" } } } },
    },
  });
  return updated ? mapLeadToDto(updated) : null;
}

export async function createLeadQuotation(
  prisma: DbClient,
  leadId: string,
  input: {
    title: string;
    notes?: string;
    validDays: number;
    items: Array<{
      description: string;
      quantityLabel?: string;
      amountPaise: number;
    }>;
  },
  actorId: string,
): Promise<QuotationDto | null> {
  const lead = await prisma.consultancyLead.findUnique({
    where: { id: leadId },
  });
  if (!lead) return null;

  const totalPaise = input.items.reduce(
    (sum, item) => sum + item.amountPaise,
    0,
  );
  const validUntil = new Date(
    Date.now() + input.validDays * 24 * 60 * 60 * 1000,
  );

  const quotationId = crypto.randomUUID();
  const quoteNumber = makeReferenceCode("DPH-Q");
  const shouldMoveToQuoted =
    lead.status === "new" || lead.status === "contacted";

  await prisma.$transaction([
    prisma.quotation.create({
      data: {
        id: quotationId,
        quoteNumber,
        leadId,
        title: input.title.trim(),
        status: "sent",
        totalPaise,
        validUntil,
        notes: input.notes?.trim() || null,
        createdBy: actorId,
      },
    }),
    ...(input.items.length > 0
      ? [
          prisma.quotationItem.createMany({
            data: input.items.map((it, idx) => ({
              quotationId,
              description: it.description.trim(),
              quantityLabel: it.quantityLabel?.trim() || null,
              amountPaise: it.amountPaise,
              sortOrder: idx + 1,
            })),
          }),
        ]
      : []),
    ...(shouldMoveToQuoted
      ? [
          prisma.consultancyLead.update({
            where: { id: leadId },
            data: { status: "quoted" },
          }),
          prisma.leadStatusHistory.create({
            data: {
              leadId,
              fromStatus: lead.status,
              toStatus: "quoted",
              changedBy: actorId,
              note: `Quotation ${quoteNumber} created`,
            },
          }),
        ]
      : []),
  ]);

  const full = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: { items: { orderBy: { sortOrder: "asc" } } },
  });

  return {
    id: full!.id,
    quoteNumber: full!.quoteNumber,
    leadId: full!.leadId,
    title: full!.title,
    status: full!.status as QuotationDto["status"],
    totalPaise: full!.totalPaise,
    validUntil: full!.validUntil?.toISOString() ?? null,
    notes: full!.notes,
    createdAt: full!.createdAt.toISOString(),
    items: full!.items,
  };
}

export async function getWhatsappTemplates(
  prisma: DbClient,
): Promise<WhatsappTemplateItem[]> {
  const row = await prisma.siteSetting.findUnique({
    where: { key: "consultancy_whatsapp_templates" },
  });
  if (Array.isArray(row?.valueJson) && row.valueJson.length > 0) {
    return row.valueJson as unknown as WhatsappTemplateItem[];
  }
  return DEFAULT_WHATSAPP_TEMPLATES;
}

export async function saveWhatsappTemplates(
  prisma: DbClient,
  templates: WhatsappTemplateItem[],
  actorId: string,
): Promise<WhatsappTemplateItem[]> {
  await prisma.siteSetting.upsert({
    where: { key: "consultancy_whatsapp_templates" },
    update: {
      groupName: "consultancy",
      valueJson: templates as unknown as Prisma.InputJsonValue,
      updatedBy: actorId,
    },
    create: {
      key: "consultancy_whatsapp_templates",
      groupName: "consultancy",
      valueJson: templates as unknown as Prisma.InputJsonValue,
      updatedBy: actorId,
    },
  });
  return templates;
}

function mapLeadToDto(row: {
  id: string;
  referenceCode: string;
  userId: string | null;
  name: string;
  companyName: string;
  phone: string;
  whatsapp: string | null;
  email: string | null;
  city: string | null;
  businessStage: string | null;
  budgetRange: string | null;
  sourceTrack: string;
  status: string;
  assignedTo: string | null;
  internalNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
  selections?: Array<{
    id: string;
    categoryId: string | null;
    categoryName: string;
  }>;
  answers?: Array<{
    id: string;
    fieldKey: string;
    fieldLabel: string;
    fieldType: string;
    valueJson: unknown;
  }>;
  statusHistory?: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    changedBy: string | null;
    note: string | null;
    createdAt: Date;
  }>;
  quotations?: Array<{
    id: string;
    quoteNumber: string;
    leadId: string;
    title: string;
    status: string;
    totalPaise: number;
    validUntil: Date | null;
    notes: string | null;
    createdAt: Date;
    items: Array<{
      id: string;
      description: string;
      quantityLabel: string | null;
      amountPaise: number;
      sortOrder: number;
    }>;
  }>;
}): ConsultancyLeadDto {
  return {
    id: row.id,
    referenceCode: row.referenceCode,
    userId: row.userId,
    name: row.name,
    companyName: row.companyName,
    phone: row.phone,
    whatsapp: row.whatsapp,
    email: row.email,
    city: row.city,
    businessStage: row.businessStage,
    budgetRange: row.budgetRange,
    sourceTrack: row.sourceTrack,
    status: row.status as LeadPipelineStatus,
    assignedTo: row.assignedTo,
    internalNotes: row.internalNotes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    selections: (row.selections ?? []).map((s) => ({
      id: s.id,
      categoryId: s.categoryId,
      categoryName: s.categoryName,
    })),
    answers: (row.answers ?? []).map((a) => ({
      id: a.id,
      fieldKey: a.fieldKey,
      fieldLabel: a.fieldLabel,
      fieldType: a.fieldType,
      valueJson: a.valueJson,
    })),
    statusHistory: (row.statusHistory ?? []).map((h) => ({
      id: h.id,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      changedBy: h.changedBy,
      note: h.note,
      createdAt: h.createdAt.toISOString(),
    })),
    quotations: (row.quotations ?? []).map((q) => ({
      id: q.id,
      quoteNumber: q.quoteNumber,
      leadId: q.leadId,
      title: q.title,
      status: q.status as QuotationDto["status"],
      totalPaise: q.totalPaise,
      validUntil: q.validUntil?.toISOString() ?? null,
      notes: q.notes,
      createdAt: q.createdAt.toISOString(),
      items: q.items ?? [],
    })),
  };
}

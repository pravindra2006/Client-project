import type {
  CategoryMigrationReport,
  ConsultancyLeadDto,
  ConsultancyPageStateDto,
  ConsultancySection,
  ConversionAnalyticsDto,
  LeadPipelineStatus,
  PageRevisionDto,
  QuotationDto,
  ServiceCategoryDto,
  VendorCsvImportReport,
  WhatsappTemplateItem,
} from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchStudioCategories(): Promise<{
  categories: ServiceCategoryDto[];
}> {
  const { data } = await apiFetch<{ categories: ServiceCategoryDto[] }>(
    "/api/admin/studio/categories",
  );
  return data;
}

export async function upsertStudioCategory(
  payload: Record<string, unknown>,
): Promise<{ category: ServiceCategoryDto }> {
  const { data } = await apiFetch<{ category: ServiceCategoryDto }>(
    "/api/admin/studio/categories",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return data;
}

export async function patchStudioCategory(
  id: string,
  payload: Record<string, unknown>,
): Promise<{ category: ServiceCategoryDto }> {
  const { data } = await apiFetch<{ category: ServiceCategoryDto }>(
    `/api/admin/studio/categories/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  return data;
}

export async function deleteStudioCategory(
  id: string,
  reassignToId?: string,
): Promise<void> {
  const qs = reassignToId
    ? `?reassignToId=${encodeURIComponent(reassignToId)}`
    : "";
  await apiFetch(
    `/api/admin/studio/categories/${encodeURIComponent(id)}${qs}`,
    { method: "DELETE" },
  );
}

export async function migrateStudioCategories(): Promise<{
  report: CategoryMigrationReport;
}> {
  const { data } = await apiFetch<{ report: CategoryMigrationReport }>(
    "/api/admin/studio/categories/migrate",
    { method: "POST" },
  );
  return data;
}

export async function fetchStudioBlocks(): Promise<{
  page: ConsultancyPageStateDto;
}> {
  const { data } = await apiFetch<{ page: ConsultancyPageStateDto }>(
    "/api/admin/studio/blocks",
  );
  return data;
}

export async function saveStudioDraft(payload: {
  expectedDraftVersion?: number;
  blocksJson?: ConsultancySection[];
  formJson?: Record<string, unknown>;
  metaJson?: Record<string, unknown>;
}): Promise<{ page: ConsultancyPageStateDto }> {
  const { data } = await apiFetch<{ page: ConsultancyPageStateDto }>(
    "/api/admin/studio/blocks",
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  return data;
}

export async function reorderStudioBlocks(payload: {
  orderedIds: string[];
  expectedDraftVersion?: number;
}): Promise<{ page: ConsultancyPageStateDto }> {
  const { data } = await apiFetch<{ page: ConsultancyPageStateDto }>(
    "/api/admin/studio/blocks/reorder",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return data;
}

export async function publishStudioDraft(
  changelog?: string,
): Promise<{ page: ConsultancyPageStateDto; revision: PageRevisionDto }> {
  const { data } = await apiFetch<{
    page: ConsultancyPageStateDto;
    revision: PageRevisionDto;
  }>("/api/admin/studio/blocks/publish", {
    method: "POST",
    body: JSON.stringify({ changelog }),
  });
  return data;
}

export async function rollbackStudioRevision(
  revisionId: string,
): Promise<{ page: ConsultancyPageStateDto }> {
  const { data } = await apiFetch<{ page: ConsultancyPageStateDto }>(
    "/api/admin/studio/blocks/rollback",
    {
      method: "POST",
      body: JSON.stringify({ revisionId }),
    },
  );
  return data;
}

export async function fetchStudioLeads(params?: {
  status?: string;
  city?: string;
  q?: string;
}): Promise<{ leads: ConsultancyLeadDto[] }> {
  const sp = new URLSearchParams();
  if (params?.status) sp.set("status", params.status);
  if (params?.city) sp.set("city", params.city);
  if (params?.q) sp.set("q", params.q);
  const qs = sp.toString();
  const { data } = await apiFetch<{ leads: ConsultancyLeadDto[] }>(
    `/api/admin/studio/leads${qs ? `?${qs}` : ""}`,
  );
  return data;
}

export async function updateStudioLeadStage(
  id: string,
  status: LeadPipelineStatus,
  note?: string,
): Promise<{ lead: ConsultancyLeadDto }> {
  const { data } = await apiFetch<{ lead: ConsultancyLeadDto }>(
    `/api/admin/studio/leads/${encodeURIComponent(id)}/stage`,
    {
      method: "PATCH",
      body: JSON.stringify({ status, note }),
    },
  );
  return data;
}

export async function updateStudioLeadNotes(
  id: string,
  internalNotes: string,
): Promise<void> {
  await apiFetch(`/api/admin/studio/leads/${encodeURIComponent(id)}/notes`, {
    method: "POST",
    body: JSON.stringify({ internalNotes }),
  });
}

export async function createStudioQuotation(
  leadId: string,
  payload: {
    title: string;
    notes?: string;
    validDays?: number;
    items: Array<{
      description: string;
      quantityLabel?: string;
      amountPaise: number;
    }>;
  },
): Promise<{ quotation: QuotationDto }> {
  const { data } = await apiFetch<{ quotation: QuotationDto }>(
    `/api/admin/studio/leads/${encodeURIComponent(leadId)}/quotations`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return data;
}

export async function fetchWhatsappTemplates(): Promise<{
  templates: WhatsappTemplateItem[];
}> {
  const { data } = await apiFetch<{ templates: WhatsappTemplateItem[] }>(
    "/api/admin/studio/whatsapp-templates",
  );
  return data;
}

export async function saveWhatsappTemplates(
  templates: WhatsappTemplateItem[],
): Promise<{ templates: WhatsappTemplateItem[] }> {
  const { data } = await apiFetch<{ templates: WhatsappTemplateItem[] }>(
    "/api/admin/studio/whatsapp-templates",
    {
      method: "PUT",
      body: JSON.stringify({ templates }),
    },
  );
  return data;
}

export async function importVendorsCsv(csvText: string): Promise<{
  report: VendorCsvImportReport;
}> {
  const { data } = await apiFetch<{ report: VendorCsvImportReport }>(
    "/api/admin/studio/vendors/import",
    {
      method: "POST",
      body: JSON.stringify({ csvText }),
    },
  );
  return data;
}

export async function verifyStudioVendor(
  vendorId: string,
  payload: {
    verificationStatus: "pending" | "verified" | "rejected";
    displayApproved?: boolean;
  },
): Promise<void> {
  await apiFetch(
    `/api/admin/studio/vendors/${encodeURIComponent(vendorId)}/verify`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchStudioAnalytics(): Promise<{
  analytics: ConversionAnalyticsDto;
}> {
  const { data } = await apiFetch<{ analytics: ConversionAnalyticsDto }>(
    "/api/admin/studio/analytics",
  );
  return data;
}

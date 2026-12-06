import type {
  BusinessAssessmentDto,
  ConsultancyLeadDto,
  PortalOverviewDto,
  SampleStatus,
  VendorShortlistItemDto,
} from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchPortalOverview(): Promise<PortalOverviewDto> {
  const { data } = await apiFetch<PortalOverviewDto>("/api/portal/overview");
  return data;
}

export async function fetchPortalShortlist(): Promise<{
  items: VendorShortlistItemDto[];
}> {
  const { data } = await apiFetch<{ items: VendorShortlistItemDto[] }>(
    "/api/portal/shortlist",
  );
  return data;
}

export async function upsertPortalShortlist(payload: {
  vendorId: string;
  sampleStatus?: SampleStatus;
  quotedRate?: string | null;
  privateNotes?: string | null;
  isPinned?: boolean;
}): Promise<{ item: VendorShortlistItemDto }> {
  const { data } = await apiFetch<{ item: VendorShortlistItemDto }>(
    "/api/portal/shortlist",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return data;
}

export async function removePortalShortlist(vendorId: string): Promise<void> {
  await apiFetch(`/api/portal/shortlist/${encodeURIComponent(vendorId)}`, {
    method: "DELETE",
  });
}

export function getShortlistCsvUrl(): string {
  return "/api/portal/shortlist?format=csv";
}

export async function fetchPortalRoadmap(): Promise<{
  assessment: BusinessAssessmentDto | null;
}> {
  const { data } = await apiFetch<{ assessment: BusinessAssessmentDto | null }>(
    "/api/portal/roadmap",
  );
  return data;
}

export async function fetchPortalEnquiries(): Promise<{
  leads: ConsultancyLeadDto[];
}> {
  const { data } = await apiFetch<{ leads: ConsultancyLeadDto[] }>(
    "/api/portal/enquiries",
  );
  return data;
}

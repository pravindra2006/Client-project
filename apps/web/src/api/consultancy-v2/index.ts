import type {
  AnalyticsEventName,
  BusinessAssessmentDto,
  ConsultancyBootstrapData,
  ConsultancyLeadDto,
  MatchPreviewResponse,
} from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchConsultancyBootstrap(
  previewDraft = false,
): Promise<ConsultancyBootstrapData> {
  const qs = previewDraft ? "?preview=draft" : "";
  const { data } = await apiFetch<ConsultancyBootstrapData>(
    `/api/consultancy/bootstrap${qs}`,
  );
  return data;
}

export async function fetchConsultancyMatchPreview(params: {
  categoryIds?: string[];
  categoryNames?: string[];
  city?: string;
}): Promise<MatchPreviewResponse> {
  const search = new URLSearchParams();
  if (params.categoryIds?.length) {
    search.set("categoryIds", params.categoryIds.join(","));
  }
  if (params.categoryNames?.length) {
    search.set("categoryNames", params.categoryNames.join(","));
  }
  if (params.city?.trim()) {
    search.set("city", params.city.trim());
  }
  const qs = search.toString();
  const { data } = await apiFetch<MatchPreviewResponse>(
    `/api/consultancy/match-preview${qs ? `?${qs}` : ""}`,
  );
  return data;
}

export async function createConsultancyLeadV2(payload: {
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
    valueJson: unknown;
  }>;
  website?: string;
}): Promise<ConsultancyLeadDto> {
  const { data } = await apiFetch<ConsultancyLeadDto>(
    "/api/consultancy/leads",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return data;
}

export async function fetchBusinessNavigator(
  sessionToken?: string,
): Promise<{ assessment: BusinessAssessmentDto | null }> {
  const qs = sessionToken
    ? `?sessionToken=${encodeURIComponent(sessionToken)}`
    : "";
  const { data } = await apiFetch<{ assessment: BusinessAssessmentDto | null }>(
    `/api/consultancy/navigator${qs}`,
  );
  return data;
}

export async function saveBusinessNavigator(payload: {
  sessionToken?: string;
  businessType?: string;
  businessStage?: string;
  investmentBudget?: string;
  operationalJson?: Record<string, unknown>;
  selectedCategoryIdsJson?: string[];
  answersJson?: Record<string, unknown>;
  currentStep?: number;
  complete?: boolean;
}): Promise<{ assessment: BusinessAssessmentDto }> {
  const { data } = await apiFetch<{ assessment: BusinessAssessmentDto }>(
    "/api/consultancy/navigator",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return data;
}

export async function trackConsultancyEvent(payload: {
  eventName: AnalyticsEventName;
  sessionHash?: string;
  categorySlug?: string;
  city?: string;
  metadataJson?: Record<string, unknown>;
}): Promise<void> {
  try {
    await apiFetch("/api/consultancy/events", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking analytics
  }
}

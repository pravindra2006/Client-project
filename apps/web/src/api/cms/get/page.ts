import type {
  CompanyIdentitySettings,
  GalleryItemDto,
} from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export interface CmsPagePayload {
  configured: boolean;
  page: { title: string; contentJson: Record<string, unknown> } | null;
  section: { title: string; contentJson: Record<string, unknown> } | null;
  identity: CompanyIdentitySettings;
  galleryItems: GalleryItemDto[];
}

export async function fetchCmsPage(slug: string): Promise<CmsPagePayload> {
  const { data } = await apiFetch<CmsPagePayload>(
    `/api/cms/page/${encodeURIComponent(slug)}`,
  );
  return data;
}

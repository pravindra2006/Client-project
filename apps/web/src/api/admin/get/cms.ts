import type { AdminCmsPayload } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchAdminCms(): Promise<AdminCmsPayload> {
  const { data } = await apiFetch<AdminCmsPayload>("/api/admin/cms");
  return data;
}

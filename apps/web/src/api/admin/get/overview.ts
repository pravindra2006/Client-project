import type { AdminOverviewData } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchAdminOverview(): Promise<AdminOverviewData> {
  const { data } = await apiFetch<AdminOverviewData>("/api/admin/overview");
  return data;
}

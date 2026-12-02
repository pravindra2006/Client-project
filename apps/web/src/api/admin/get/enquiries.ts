import type { AdminEnquiriesPayload } from "@devashish/shared";
import { apiFetch, getApiBaseUrl } from "@/lib/api";

export async function fetchAdminEnquiries(): Promise<AdminEnquiriesPayload> {
  const { data } = await apiFetch<AdminEnquiriesPayload>(
    "/api/admin/enquiries",
  );
  return data;
}

export function getAdminEnquiriesCsvUrl(): string {
  return `${getApiBaseUrl()}/api/admin/enquiries?format=csv`;
}

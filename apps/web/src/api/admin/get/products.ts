import type { AdminProductsPayload } from "@devashish/shared";
import { apiFetch, getApiBaseUrl } from "@/lib/api";

export async function fetchAdminProducts(): Promise<AdminProductsPayload> {
  const { data } = await apiFetch<AdminProductsPayload>("/api/admin/products");
  return data;
}

export function getAdminProductsCsvUrl(): string {
  return `${getApiBaseUrl()}/api/admin/products?format=csv`;
}

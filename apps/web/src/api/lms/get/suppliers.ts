import type { VendorDirectoryItemDto } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchLmsSuppliers(): Promise<VendorDirectoryItemDto[]> {
  const { data } = await apiFetch<{ suppliers: VendorDirectoryItemDto[] }>(
    "/api/lms/suppliers",
  );
  return data.suppliers;
}

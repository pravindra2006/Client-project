import type { VendorDirectoryItemDto } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export interface SupplierDirectoryAccessSummary {
  packageName: string | null;
  bundleLabel: string | null;
  unlockAllCategories: boolean;
  lockedCategoryNames: string[];
  includeMarketingSocial: boolean;
  allowCsvExport: boolean;
}

export async function fetchLmsSuppliersWithAccess(): Promise<{
  suppliers: VendorDirectoryItemDto[];
  accessSummary: SupplierDirectoryAccessSummary;
}> {
  const { data } = await apiFetch<{
    suppliers: VendorDirectoryItemDto[];
    accessSummary?: SupplierDirectoryAccessSummary;
  }>("/api/lms/suppliers");
  return {
    suppliers: data.suppliers ?? [],
    accessSummary: data.accessSummary ?? {
      packageName: null,
      bundleLabel: null,
      unlockAllCategories: true,
      lockedCategoryNames: [],
      includeMarketingSocial: true,
      allowCsvExport: true,
    },
  };
}

export async function fetchLmsSuppliers(): Promise<VendorDirectoryItemDto[]> {
  const res = await fetchLmsSuppliersWithAccess();
  return res.suppliers;
}

import type {
  ConsultancyConfigSettings,
  PackageDto,
  VendorTeaserDto,
} from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export interface PackagesDirectoryResponse {
  packages: PackageDto[];
  consultancyConfig?: ConsultancyConfigSettings;
  directoryPreview?: {
    totalVendors: number;
    cities: string[];
    categories: string[];
    teasers: VendorTeaserDto[];
  };
}

export async function fetchPackagesDirectory() {
  return apiFetch<PackagesDirectoryResponse, { configured?: boolean }>(
    "/api/packages",
  );
}

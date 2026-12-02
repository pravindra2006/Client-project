import type { CategoryDto, ProductDto } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export interface ProductsApiPayload {
  items: ProductDto[];
  categories: CategoryDto[];
  facets: { families: string[]; industries: string[] };
}

export interface ProductsApiMeta {
  configured: boolean;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export async function fetchProductsList(
  searchParams: URLSearchParams,
  viewMode: "grid" | "ratelist",
): Promise<{ data: ProductsApiPayload; meta?: ProductsApiMeta }> {
  const apiParams = new URLSearchParams(searchParams);
  apiParams.delete("view");
  if (viewMode === "ratelist" && !apiParams.has("limit")) {
    apiParams.set("limit", "120");
  }
  const qs = apiParams.toString();
  return apiFetch<ProductsApiPayload, ProductsApiMeta>(
    qs ? `/api/products?${qs}` : "/api/products",
  );
}

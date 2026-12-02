import type { CategoryDto, ProductDto } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export interface ProductDetailPayload {
  configured: boolean;
  product: ProductDto | null;
  category: CategoryDto | null;
}

export async function fetchProductBySlug(
  slug: string,
): Promise<ProductDetailPayload> {
  const { data } = await apiFetch<ProductDetailPayload>(
    `/api/products/${encodeURIComponent(slug)}`,
  );
  return data;
}

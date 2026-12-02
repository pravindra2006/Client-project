import { apiFetch } from "@/lib/api";

export async function deleteAdminCatalogEntity(
  entity: "product" | "category",
  id: string,
) {
  const { data } = await apiFetch(
    `/api/admin/products?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  return data;
}

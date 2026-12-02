import { apiFetch } from "@/lib/api";

export async function saveAdminCatalogEntity(payload: Record<string, unknown>) {
  const { data } = await apiFetch("/api/admin/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data;
}

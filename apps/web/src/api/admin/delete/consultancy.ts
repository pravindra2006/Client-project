import { apiFetch } from "@/lib/api";

export async function deleteAdminConsultancyEntity(entity: string, id: string) {
  const { data } = await apiFetch(
    `/api/admin/consultancy?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  return data;
}

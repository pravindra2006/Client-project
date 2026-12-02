import { apiFetch } from "@/lib/api";

export async function deleteAdminCmsEntity(entity: string, id: string) {
  const { data } = await apiFetch(
    `/api/admin/cms?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  return data;
}

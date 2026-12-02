import { apiFetch } from "@/lib/api";

export async function saveAdminCmsEntity(payload: Record<string, unknown>) {
  const { data } = await apiFetch("/api/admin/cms", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return data;
}

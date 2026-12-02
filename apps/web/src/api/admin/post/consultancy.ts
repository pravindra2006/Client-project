import { apiFetch } from "@/lib/api";

export async function saveAdminConsultancyEntity(
  payload: Record<string, unknown>,
) {
  const { data } = await apiFetch("/api/admin/consultancy", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data;
}

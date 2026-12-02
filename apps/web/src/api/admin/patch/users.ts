import { apiFetch } from "@/lib/api";

export async function updateAdminUserRoleStatus(payload: {
  userId: string;
  role: string;
  status: string;
}) {
  const { data } = await apiFetch("/api/admin/users", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data;
}

import type { AdminUsersPayload } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchAdminUsers(): Promise<AdminUsersPayload> {
  const { data } = await apiFetch<AdminUsersPayload>("/api/admin/users");
  return data;
}

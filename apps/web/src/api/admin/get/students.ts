import type { AdminStudentsPayload } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchAdminStudents(): Promise<AdminStudentsPayload> {
  const { data } = await apiFetch<AdminStudentsPayload>("/api/admin/students");
  return data;
}

import type { StudentMeData } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchStudentMe(): Promise<StudentMeData> {
  const { data } = await apiFetch<StudentMeData>("/api/student/me");
  return data;
}

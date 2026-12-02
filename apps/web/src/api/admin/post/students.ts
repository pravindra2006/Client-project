import { apiFetch } from "@/lib/api";

export async function grantAdminStudentEnrollment(payload: {
  userId: string;
  packageId: string;
  validityDays: number;
}) {
  const { data } = await apiFetch("/api/admin/students", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data;
}

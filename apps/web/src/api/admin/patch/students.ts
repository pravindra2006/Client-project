import { apiFetch } from "@/lib/api";

export async function updateAdminEnrollmentStatus(
  enrollmentId: string,
  status: string,
) {
  const { data } = await apiFetch("/api/admin/students", {
    method: "PATCH",
    body: JSON.stringify({ enrollmentId, status }),
  });
  return data;
}

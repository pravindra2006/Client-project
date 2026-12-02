import { apiFetch } from "@/lib/api";

export async function updateAdminEnquiryStatus(id: string, status: string) {
  const { data } = await apiFetch("/api/admin/enquiries", {
    method: "PATCH",
    body: JSON.stringify({ id, status }),
  });
  return data;
}

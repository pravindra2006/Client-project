import type { AdminConsultancyPayload } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchAdminConsultancy(): Promise<AdminConsultancyPayload> {
  const { data } = await apiFetch<AdminConsultancyPayload>(
    "/api/admin/consultancy",
  );
  return data;
}

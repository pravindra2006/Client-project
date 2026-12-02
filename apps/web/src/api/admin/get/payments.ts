import type { AdminPaymentsPayload } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchAdminPayments(): Promise<AdminPaymentsPayload> {
  const { data } = await apiFetch<AdminPaymentsPayload>("/api/admin/payments");
  return data;
}

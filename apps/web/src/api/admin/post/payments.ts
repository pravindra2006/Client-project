import { apiFetch } from "@/lib/api";

export async function refundAdminPayment(paymentId: string) {
  const { data } = await apiFetch("/api/admin/payments", {
    method: "POST",
    body: JSON.stringify({ paymentId }),
  });
  return data;
}

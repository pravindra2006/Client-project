import type { EnquiryFormInput } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function submitEnquiry(payload: EnquiryFormInput) {
  const { data } = await apiFetch<{ referenceCode: string }>("/api/enquiries", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data;
}

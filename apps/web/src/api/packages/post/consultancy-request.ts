import { apiFetch } from "@/lib/api";

export interface ConsultancyRequestAnswer {
  fieldId: string;
  key: string;
  label: string;
  type: string;
  value: string | string[] | boolean;
}

export interface SubmitConsultancyRequestInput {
  name: string;
  companyName?: string;
  phone: string;
  email?: string;
  city?: string;
  businessType?: string;
  notes?: string;
  answers: ConsultancyRequestAnswer[];
  website?: string;
}

export interface SubmitConsultancyRequestResult {
  id: string;
  referenceCode: string;
  createdAt: string;
}

export async function submitConsultancyRequest(
  payload: SubmitConsultancyRequestInput,
): Promise<SubmitConsultancyRequestResult> {
  const { data } = await apiFetch<SubmitConsultancyRequestResult>(
    "/api/packages/consultancy-request",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return data;
}

import { apiFetch } from "@/lib/api";

export async function fetchResourceSignedUrl(
  resourceId: string,
): Promise<string> {
  const { data } = await apiFetch<{ signedUrl: string }>(
    `/api/lms/resources/${resourceId}/signed-url`,
  );
  return data.signedUrl;
}

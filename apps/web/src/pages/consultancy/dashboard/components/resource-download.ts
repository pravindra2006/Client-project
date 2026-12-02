import { fetchResourceSignedUrl } from "@/api/lms";

export async function openSignedResourceDownload(
  resourceId: string,
): Promise<void> {
  const signedUrl = await fetchResourceSignedUrl(resourceId);
  const popup = window.open(signedUrl, "_blank", "noopener,noreferrer");
  if (!popup) {
    window.location.assign(signedUrl);
  }
}

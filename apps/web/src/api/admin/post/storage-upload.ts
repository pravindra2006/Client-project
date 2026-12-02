import { apiFetch } from "@/lib/api";

export interface AdminUploadResult {
  key: string;
  bucket: "public" | "private";
  publicUrl: string | null;
}

export async function uploadAdminStorageFile(
  file: File,
  bucket: "public" | "private",
): Promise<AdminUploadResult> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("bucket", bucket);
  const { data } = await apiFetch<AdminUploadResult>(
    "/api/admin/storage/upload",
    {
      method: "POST",
      body: fd,
    },
  );
  return data;
}

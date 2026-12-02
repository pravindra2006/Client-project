import { apiFetch } from "@/lib/api";
import type { MainShellData } from "@/lib/state";

export async function fetchCmsShell(): Promise<MainShellData> {
  const { data } = await apiFetch<MainShellData>("/api/cms/shell");
  return data;
}

import type { LiveClassDto } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchLmsClasses(): Promise<LiveClassDto[]> {
  const { data } = await apiFetch<{ classes: LiveClassDto[] }>(
    "/api/lms/classes",
  );
  return data.classes;
}

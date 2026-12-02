import type { LessonResourceDto } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export async function fetchLmsDownloads(): Promise<LessonResourceDto[]> {
  const { data } = await apiFetch<{ resources: LessonResourceDto[] }>(
    "/api/lms/downloads",
  );
  return data.resources;
}

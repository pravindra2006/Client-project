import { apiFetch } from "@/lib/api";

export interface LearningModuleItem {
  id: string;
  moduleNumber: number;
  title: string;
  summary: string | null;
  lessons: Array<{ id: string; title: string; isCompleted: boolean }>;
}

export async function fetchLmsModules(): Promise<LearningModuleItem[]> {
  const { data } = await apiFetch<{ modules: LearningModuleItem[] }>(
    "/api/lms/modules",
  );
  return data.modules;
}

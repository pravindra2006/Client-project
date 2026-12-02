import { apiFetch } from "@/lib/api";

export async function updateLessonProgress(
  lessonId: string,
  isCompleted: boolean,
) {
  const { data } = await apiFetch("/api/lms/progress", {
    method: "POST",
    body: JSON.stringify({ lessonId, isCompleted }),
  });
  return data;
}

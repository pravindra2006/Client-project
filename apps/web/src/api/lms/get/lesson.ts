import { apiFetch } from "@/lib/api";

export interface LessonDetail {
  id: string;
  title: string;
  contentMd: string | null;
  signedVideoUrl: string | null;
  isCompleted: boolean;
  resources: Array<{ id: string; title: string; resourceType: string }>;
}

export async function fetchLmsLesson(lessonId: string): Promise<{
  lesson: LessonDetail;
  watermarkIdentity: string;
}> {
  const { data } = await apiFetch<{
    lesson: LessonDetail;
    watermarkIdentity: string;
  }>(`/api/lms/lessons/${lessonId}`);
  return data;
}

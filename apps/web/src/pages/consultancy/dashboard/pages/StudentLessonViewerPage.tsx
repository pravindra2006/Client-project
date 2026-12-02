import * as React from "react";
import { Link, useParams } from "react-router-dom";
import { Download } from "lucide-react";
import {
  fetchLmsLesson,
  updateLessonProgress,
  type LessonDetail,
} from "@/api/lms";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardSkeletonGrid,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { useStudentPortalContext } from "@/lib/state";
import { LockedGate, openSignedResourceDownload } from "../components";

export function StudentLessonViewerPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const { me, reloadMe } = useStudentPortalContext();
  const [actionError, setActionError] = React.useState<string | null>(null);

  const { data, setData, loading, error } = useAsyncData<{
    lesson: LessonDetail;
    watermarkIdentity: string;
  } | null>(
    () =>
      me.unlocked && lessonId
        ? fetchLmsLesson(lessonId)
        : Promise.resolve(null),
    [me.unlocked, lessonId],
  );

  if (!me.unlocked || error) {
    return <LockedGate title="Lesson Content Locked" />;
  }
  if (loading || !data?.lesson) return <CardSkeletonGrid count={1} />;

  const { lesson, watermarkIdentity } = data;

  async function toggleComplete() {
    setActionError(null);
    try {
      await updateLessonProgress(lesson.id, !lesson.isCompleted);
      setData({
        watermarkIdentity,
        lesson: { ...lesson, isCompleted: !lesson.isCompleted },
      });
      await reloadMe();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update progress.",
      );
    }
  }

  async function handleDownload(resourceId: string) {
    setActionError(null);
    try {
      await openSignedResourceDownload(resourceId);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to download this file right now. Please try again.",
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/consultancy/dashboard/learning"
          className="text-sm font-medium text-indigo hover:underline"
        >
          &larr; Back to Curriculum
        </Link>
        <Button
          variant={lesson.isCompleted ? "secondary" : "consultancy"}
          size="sm"
          onClick={toggleComplete}
        >
          {lesson.isCompleted ? "Completed" : "Mark Complete"}
        </Button>
      </div>

      {actionError ? <Alert variant="error">{actionError}</Alert> : null}

      <h1 className="font-serif text-3xl font-semibold">{lesson.title}</h1>

      {lesson.signedVideoUrl ? (
        <div className="relative overflow-hidden rounded-lg bg-charcoal">
          <video
            src={lesson.signedVideoUrl}
            controls
            controlsList="nodownload"
            className="aspect-video w-full"
          />
          <div className="pointer-events-none absolute right-3 top-3 rounded bg-charcoal/70 px-2 py-1 font-mono text-[10px] text-surface/80">
            Licensed: {watermarkIdentity}
          </div>
        </div>
      ) : null}

      {lesson.contentMd ? (
        <Card>
          <CardContent className="p-6 text-sm whitespace-pre-line">
            {lesson.contentMd}
          </CardContent>
        </Card>
      ) : null}

      {lesson.resources.length > 0 ? (
        <Card>
          <CardContent className="p-6 space-y-3">
            <h2 className="font-serif text-xl font-semibold">
              Private Downloads (60s Signed URL)
            </h2>
            {lesson.resources.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between border-t border-border-subtle pt-3"
              >
                <span className="text-sm font-medium">{r.title}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownload(r.id)}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

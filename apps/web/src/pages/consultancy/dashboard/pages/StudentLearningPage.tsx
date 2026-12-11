import { Link } from "react-router-dom";
import { CheckCircle2, PlayCircle } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardSkeletonGrid,
} from "@/components/ui";
import { fetchLmsModules, type LearningModuleItem } from "@/api/lms";
import { useAsyncData } from "@/lib/api";
import { useStudentPortalContext } from "@/lib/state";
import { LockedGate } from "../components";

export function StudentLearningPage() {
  const { me } = useStudentPortalContext();

  const { data, loading, error } = useAsyncData<LearningModuleItem[]>(
    () => (me.unlocked ? fetchLmsModules() : Promise.resolve([])),
    [me.unlocked],
    [],
  );

  if (!me.unlocked || error) {
    return <LockedGate title="Modules & Lessons Locked" />;
  }

  if (loading) {
    return <CardSkeletonGrid count={2} />;
  }

  const modules = data ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Consultancy Curriculum</h1>
      {modules.map((m) => (
        <Card key={m.id} className="card-hover-lift">
          <CardHeader className="bg-champagne-soft/40 border-b border-border-subtle">
            <Badge variant="indigo">Module 0{m.moduleNumber}</Badge>
            <CardTitle>{m.title}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 divide-y divide-border-subtle">
            {m.lessons.map((l) => (
              <Link
                key={l.id}
                to={`/consultancy/dashboard/learning/${l.id}`}
                className="flex items-center justify-between py-3 hover:bg-champagne-soft/50 px-2 rounded"
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  {l.isCompleted ? (
                    <CheckCircle2
                      className="h-4 w-4 text-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <PlayCircle
                      className="h-4 w-4 text-indigo"
                      aria-hidden="true"
                    />
                  )}
                  {l.title}
                </span>
                <span className="text-xs font-semibold text-indigo">
                  Open &rarr;
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

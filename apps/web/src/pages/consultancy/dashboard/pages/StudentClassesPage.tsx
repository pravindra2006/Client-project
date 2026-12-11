import type { LiveClassDto } from "@devashish/shared";
import {
  Button,
  Card,
  CardContent,
  CardSkeletonGrid,
  EmptyState,
  StatusBadge,
} from "@/components/ui";
import { fetchLmsClasses } from "@/api/lms";
import { useAsyncData } from "@/lib/api";
import { useStudentPortalContext } from "@/lib/state";
import { formatDateTimeInr } from "@/lib/utils";
import { LockedGate } from "../components";

export function StudentClassesPage() {
  const { me } = useStudentPortalContext();

  const { data, loading } = useAsyncData<LiveClassDto[]>(
    () => (me.unlocked ? fetchLmsClasses() : Promise.resolve([])),
    [me.unlocked],
    [],
  );

  if (!me.unlocked) return <LockedGate title="Live Classes Locked" />;
  if (loading) return <CardSkeletonGrid count={2} />;

  const classes = data ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Live Classes</h1>
      {classes.length === 0 ? (
        <EmptyState
          title="No live classes scheduled"
          description="Upcoming workshops will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {classes.map((c) => (
            <Card key={c.id} className="card-hover-lift">
              <CardContent className="p-5 space-y-2">
                <StatusBadge status={c.status} />
                <h2 className="text-xl font-semibold">{c.title}</h2>
                <p className="text-xs text-muted">
                  {formatDateTimeInr(c.scheduledAt)}
                </p>
                <Button asChild variant="consultancy" size="sm">
                  <a
                    href={c.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Join Class
                  </a>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

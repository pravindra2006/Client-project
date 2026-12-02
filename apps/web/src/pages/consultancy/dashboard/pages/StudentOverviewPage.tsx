import { Link } from "react-router-dom";
import { Button, PageHeader, StatCard } from "@/components/ui";
import { useStudentPortalContext } from "@/lib/state";
import { formatDateInr } from "@/lib/utils";
import { LockedGate } from "../components";

export function StudentOverviewPage() {
  const { me, consultancyConfig } = useStudentPortalContext();
  if (!me.unlocked) {
    return (
      <LockedGate
        title="Subscribe to Unlock City Vendors & Social Handles"
        config={consultancyConfig}
      />
    );
  }

  const pct =
    me.totalLessons > 0
      ? Math.round((me.completedLessonsCount / me.totalLessons) * 100)
      : 0;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Active Subscription"
        title={
          consultancyConfig?.portalWelcomeHeading ??
          "Subscriber Directory Overview"
        }
        tone="indigo"
        actions={
          <Button asChild variant="consultancy">
            <Link to="/consultancy/dashboard/suppliers">
              Open City Vendor Directory
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard
          label="Blueprints Completed"
          value={`${pct}%`}
          tone="indigo"
          className="card-hover-lift"
        />
        <StatCard
          label="Subscription Validity"
          value={
            me.earliestExpiry ? formatDateInr(me.earliestExpiry) : "Active"
          }
          className="card-hover-lift"
        />
        <StatCard
          label="1-on-1 Advisory Credits"
          value={me.totalConsultationCredits}
          tone="champagne"
          className="card-hover-lift"
        />
      </div>
    </div>
  );
}

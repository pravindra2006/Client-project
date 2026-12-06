import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Circle, Sparkles } from "lucide-react";
import type { PortalOverviewDto } from "@devashish/shared";
import { fetchPortalOverview } from "@/api";
import {
  Badge,
  Button,
  Card,
  CardContent,
  PageHeader,
  StatCard,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { useStudentPortalContext } from "@/lib/state";
import { formatDateInr } from "@/lib/utils";
import { LockedGate } from "../components";

export function StudentOverviewPage() {
  const { me, consultancyConfig } = useStudentPortalContext();
  const { data: overview } = useAsyncData<PortalOverviewDto>(
    () => fetchPortalOverview(),
    [me.unlocked],
  );

  if (!me.unlocked) {
    return (
      <LockedGate
        title="Subscribe to Unlock City Vendors & Social Handles"
        config={consultancyConfig}
        upgradePrompt={overview?.upgradePrompt}
      />
    );
  }

  const totalLessons = overview?.totalLessonsCount ?? me.totalLessons;
  const completedLessons =
    overview?.completedLessonsCount ?? me.completedLessonsCount;
  const pct =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const milestones = overview?.milestones ?? [];
  const up = overview?.upgradePrompt;
  const hasUpgradeItems =
    up &&
    (up.additionalModules > 0 ||
      up.additionalAdvisoryCredits > 0 ||
      up.additionalVendorContacts > 0);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={overview?.activePlanName ?? "Active Subscription"}
        title={
          consultancyConfig?.portalWelcomeHeading ??
          "Customer Business Workspace"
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Learning Progress"
          value={`${pct}%`}
          tone="indigo"
          className="card-hover-lift"
        />
        <StatCard
          label="Saved Vendors"
          value={overview?.shortlistedCount ?? 0}
          className="card-hover-lift"
        />
        <StatCard
          label="Active Enquiries"
          value={overview?.activeEnquiriesCount ?? 0}
          className="card-hover-lift"
        />
        <StatCard
          label="Advisory Credits Left"
          value={
            overview?.availableAdvisoryCredits ?? me.totalConsultationCredits
          }
          tone="champagne"
          className="card-hover-lift"
        />
      </div>

      {me.earliestExpiry ? (
        <p className="text-xs text-muted">
          Subscription valid until{" "}
          <strong>{formatDateInr(me.earliestExpiry)}</strong> &bull; Business
          Roadmap:{" "}
          <strong>
            {overview?.roadmapCompleted ? "Completed" : "Not started"}
          </strong>
        </p>
      ) : null}

      {/* Onboarding Milestones */}
      {milestones.length > 0 ? (
        <Card className="bg-surface">
          <CardContent className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="eyebrow-label text-indigo">Workspace Checklist</p>
                <h2 className="font-serif text-2xl font-semibold text-charcoal">
                  Onboarding Milestones
                </h2>
              </div>
              <Badge variant="outline">
                {milestones.filter((m) => m.completed).length} /{" "}
                {milestones.length} Complete
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {milestones.map((m) => (
                <div
                  key={m.key}
                  className={`rounded-lg border p-4 space-y-2 ${
                    m.completed
                      ? "border-success/30 bg-success-soft/30"
                      : "border-border-subtle bg-ivory"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    {m.completed ? (
                      <CheckCircle2
                        className="h-5 w-5 text-success shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="h-5 w-5 text-muted shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <Badge variant={m.completed ? "success" : "outline"}>
                      {m.currentCount}/{m.targetCount}
                    </Badge>
                  </div>
                  <p className="font-semibold text-sm text-charcoal">
                    {m.title}
                  </p>
                  <p className="text-xs text-muted">{m.description}</p>
                  {!m.completed ? (
                    <Link
                      to={m.ctaHref}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo hover:underline pt-1"
                    >
                      Go now{" "}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Contextual Upgrade Prompt */}
      {hasUpgradeItems && up?.recommendedPackage ? (
        <Card className="border-champagne/40 bg-champagne-soft/40">
          <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-champagne">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Expand Your Workspace Access
              </p>
              <p className="text-sm font-medium text-charcoal">
                {up.additionalModules > 0
                  ? `Access ${up.additionalModules} additional manufacturing modules`
                  : ""}
                {up.additionalModules > 0 && up.additionalAdvisoryCredits > 0
                  ? " • "
                  : ""}
                {up.additionalAdvisoryCredits > 0
                  ? `Get ${up.additionalAdvisoryCredits} more 1-on-1 advisory credits`
                  : ""}
              </p>
            </div>
            <Button asChild variant="consultancy" size="sm">
              <Link to="/consultancy/packages">
                Upgrade to {up.recommendedPackage.name}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

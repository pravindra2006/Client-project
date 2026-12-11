import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  FileEdit,
  GraduationCap,
  IndianRupee,
  Inbox,
  Package,
} from "lucide-react";
import type { AdminOverviewData } from "@devashish/shared";
import { fetchAdminOverview } from "@/api/admin";
import {
  Badge,
  CardSkeletonGrid,
  EmptyState,
  ErrorState,
  PageHeader,
  StatCard,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { formatDateTimeInr, formatInr } from "@/lib/utils";

function formatActivityLabel(action: string): string {
  return action
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function AdminExecutivePage() {
  const { data, loading, error, reload } = useAsyncData<AdminOverviewData>(
    () => fetchAdminOverview(),
    [],
  );

  if (loading) return <CardSkeletonGrid count={4} />;
  if (error || !data) {
    return (
      <ErrorState
        title="Unable to load dashboard summary"
        description={error ?? "Please refresh to try again."}
        onRetry={reload}
      />
    );
  }

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  })();

  const quickActions = [
    {
      href: "/admin/enquiries",
      label: "Review enquiries",
      text: `${data.newEnquiries} new waiting`,
      icon: Inbox,
      tone: "bg-champagne-soft text-champagne",
    },
    {
      href: "/admin/consultancy",
      label: "Manage consultancy",
      text: "Bundles, vendors & leads",
      icon: BookOpenCheck,
      tone: "bg-indigo-soft text-indigo",
    },
    {
      href: "/admin/products",
      label: "Update rate sheet",
      text: `${data.totalProducts} products listed`,
      icon: Package,
      tone: "bg-success-soft text-success",
    },
    {
      href: "/admin/cms",
      label: "Edit website",
      text: "Pages, sections & media",
      icon: FileEdit,
      tone: "bg-frame text-charcoal",
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={greeting}
        title="Business Overview"
        description="A quick snapshot of your products, enquiries, members and revenue."
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <StatCard
          label="Listed Products"
          value={data.totalProducts}
          icon={<Package aria-hidden="true" />}
        />
        <StatCard
          label="New Enquiries"
          value={data.newEnquiries}
          tone="champagne"
          icon={<Inbox aria-hidden="true" />}
        />
        <StatCard
          label="Active Members"
          value={data.activePaidStudents}
          tone="indigo"
          icon={<GraduationCap aria-hidden="true" />}
        />
        <StatCard
          label="Monthly Revenue"
          value={formatInr(data.monthlyRevenueInr)}
          tone="success"
          icon={<IndianRupee aria-hidden="true" />}
        />
        <StatCard
          label="Upcoming Live Workshops"
          value={data.upcomingLiveClasses}
          icon={<CalendarDays aria-hidden="true" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="space-y-3 xl:col-span-1">
          <h2 className="font-sans text-sm font-semibold tracking-normal text-charcoal">
            Quick actions
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  to={action.href}
                  className="group flex items-center gap-3.5 rounded-xl border border-border-subtle bg-surface p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-champagne/40 hover:shadow-soft"
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${action.tone}`}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-charcoal">
                      {action.label}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {action.text}
                    </span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-charcoal"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        </section>

        <section className="space-y-3 xl:col-span-2">
          <h2 className="font-sans text-sm font-semibold tracking-normal text-charcoal">
            Recent team activity
          </h2>
          {data.recentLogs.length === 0 ? (
            <EmptyState
              icon={<Activity className="h-6 w-6" aria-hidden="true" />}
              title="No activity yet"
              description="Changes made by your team will show up here."
            />
          ) : (
            <ol className="divide-y divide-border-subtle rounded-xl border border-border-subtle bg-surface shadow-soft">
              {data.recentLogs.map((l) => (
                <li key={l.id} className="flex items-start gap-3.5 px-5 py-4">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-frame text-muted">
                    <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-charcoal">
                      {formatActivityLabel(l.action)}
                    </p>
                    <p className="text-xs text-muted capitalize">
                      {l.entityType.replace(/_/g, " ")}
                      <span className="normal-case sm:hidden">
                        {" · "}
                        {formatDateTimeInr(l.createdAt)}
                      </span>
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className="hidden shrink-0 text-xs text-muted sm:inline-flex"
                  >
                    {formatDateTimeInr(l.createdAt)}
                  </Badge>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

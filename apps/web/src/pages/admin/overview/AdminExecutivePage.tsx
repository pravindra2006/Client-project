import type { AdminOverviewData } from "@devashish/shared";
import { fetchAdminOverview } from "@/api/admin";
import {
  Badge,
  CardSkeletonGrid,
  ErrorState,
  PageHeader,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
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

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Operations Summary" title="Business Overview" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Listed Products" value={data.totalProducts} />
        <StatCard
          label="New Customer Enquiries"
          value={data.newEnquiries}
          tone="champagne"
        />
        <StatCard
          label="Active Members"
          value={data.activePaidStudents}
          tone="indigo"
        />
        <StatCard
          label="Monthly Revenue"
          value={formatInr(data.monthlyRevenueInr)}
          tone="success"
        />
        <StatCard
          label="Upcoming Live Workshops"
          value={data.upcomingLiveClasses}
        />
      </div>

      <div className="space-y-3">
        <h2 className="font-serif text-lg font-semibold text-charcoal">
          Recent Team Activity
        </h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date &amp; Time</TableHead>
              <TableHead>Activity</TableHead>
              <TableHead>Section</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.recentLogs.map((l) => (
              <TableRow key={l.id}>
                <TableCell className="text-xs text-muted">
                  {formatDateTimeInr(l.createdAt)}
                </TableCell>
                <TableCell>
                  <Badge variant="default">
                    {formatActivityLabel(l.action)}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted capitalize">
                  {l.entityType.replace(/_/g, " ")}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

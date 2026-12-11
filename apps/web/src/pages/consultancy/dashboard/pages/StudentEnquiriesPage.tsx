import type { ConsultancyLeadDto } from "@devashish/shared";
import { fetchPortalEnquiries } from "@/api";
import {
  Badge,
  Card,
  CardContent,
  CardSkeletonGrid,
  EmptyState,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { formatDateTimeInr, formatInr } from "@/lib/utils";

export function StudentEnquiriesPage() {
  const { data, loading } = useAsyncData<{ leads: ConsultancyLeadDto[] }>(
    () => fetchPortalEnquiries(),
    [],
    { leads: [] },
  );

  if (loading) {
    return <CardSkeletonGrid count={3} />;
  }

  const leads = data?.leads ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer Workspace"
        title="My Consultancy Enquiries &amp; Quotations"
        tone="indigo"
      />

      {leads.length === 0 ? (
        <EmptyState
          title="No consultancy enquiries yet"
          description="Requests you submit from /consultancy while signed in will appear here with status updates and quotations."
        />
      ) : (
        <div className="space-y-4">
          {leads.map((lead) => (
            <Card key={lead.id} className="card-hover-lift bg-surface">
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs text-indigo">
                      {lead.referenceCode}
                    </span>
                    <h2 className="text-lg font-semibold text-charcoal">
                      {lead.businessStage || "Consultancy Request"}
                    </h2>
                    <p className="text-xs text-muted">
                      {lead.city ? `${lead.city} • ` : ""}
                      {formatDateTimeInr(lead.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={lead.status} />
                </div>

                {lead.selections.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {lead.selections.map((s) => (
                      <Badge key={s.id} variant="outline">
                        {s.categoryName}
                      </Badge>
                    ))}
                  </div>
                ) : null}

                {(lead.quotations ?? []).length > 0 ? (
                  <div className="space-y-1.5 border-t border-border-subtle pt-3">
                    <p className="text-xs font-semibold text-indigo">
                      Quotations Received
                    </p>
                    {lead.quotations!.map((q) => (
                      <div
                        key={q.id}
                        className="flex items-center justify-between text-xs bg-ivory p-2.5 rounded border border-border-subtle"
                      >
                        <span>
                          <strong>{q.quoteNumber}</strong> — {q.title}
                        </span>
                        <span className="tabular-nums font-bold">
                          {formatInr(q.totalPaise / 100)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

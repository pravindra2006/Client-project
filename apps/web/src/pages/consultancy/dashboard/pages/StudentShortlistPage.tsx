import * as React from "react";
import { Download, Pin, Save, Trash2 } from "lucide-react";
import type { SampleStatus, VendorShortlistItemDto } from "@devashish/shared";
import {
  fetchPortalShortlist,
  getShortlistCsvUrl,
  removePortalShortlist,
  upsertPortalShortlist,
} from "@/api";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardSkeletonGrid,
  EmptyState,
  FormField,
  Input,
  PageHeader,
  SelectField,
  Textarea,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { getFriendlyErrorMessage } from "@/lib/utils";

const SAMPLE_STATUS_OPTIONS: Array<{ value: SampleStatus; label: string }> = [
  { value: "not_requested", label: "Not Requested" },
  { value: "requested", label: "Sample Requested" },
  { value: "received", label: "Sample Received" },
  { value: "approved", label: "Approved for Production" },
  { value: "rejected", label: "Rejected / Not Suitable" },
];

export function StudentShortlistPage() {
  const { data, loading, reload } = useAsyncData<{
    items: VendorShortlistItemDto[];
  }>(() => fetchPortalShortlist(), [], { items: [] });

  const [drafts, setDrafts] = React.useState<
    Record<
      string,
      { sampleStatus: SampleStatus; quotedRate: string; privateNotes: string }
    >
  >({});
  const [compareIds, setCompareIds] = React.useState<string[]>([]);
  const [banner, setBanner] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const items = React.useMemo(() => data?.items ?? [], [data?.items]);

  React.useEffect(() => {
    const next: typeof drafts = {};
    for (const it of items) {
      next[it.vendorId] = {
        sampleStatus: it.sampleStatus,
        quotedRate: it.quotedRate ?? "",
        privateNotes: it.privateNotes ?? "",
      };
    }
    setDrafts(next);
  }, [items]);

  async function saveItem(item: VendorShortlistItemDto, isPinned?: boolean) {
    const d = drafts[item.vendorId];
    setBusyId(item.vendorId);
    setBanner(null);
    try {
      await upsertPortalShortlist({
        vendorId: item.vendorId,
        sampleStatus: d?.sampleStatus ?? item.sampleStatus,
        quotedRate: d?.quotedRate.trim() || null,
        privateNotes: d?.privateNotes.trim() || null,
        ...(isPinned !== undefined ? { isPinned } : {}),
      });
      setBanner({
        type: "success",
        text: `Saved shortlist notes for ${item.vendor?.supplierName ?? "vendor"}.`,
      });
      await reload();
    } catch (err) {
      setBanner({
        type: "error",
        text: getFriendlyErrorMessage(err, "Unable to save shortlist entry."),
      });
    } finally {
      setBusyId(null);
    }
  }

  async function removeItem(vendorId: string) {
    setBusyId(vendorId);
    setBanner(null);
    try {
      await removePortalShortlist(vendorId);
      setCompareIds((prev) => prev.filter((id) => id !== vendorId));
      await reload();
    } catch (err) {
      setBanner({
        type: "error",
        text: getFriendlyErrorMessage(err, "Unable to remove vendor."),
      });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <CardSkeletonGrid count={3} />;
  }

  const comparedItems = items.filter((it) => compareIds.includes(it.vendorId));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer Workspace"
        title="My Vendor Shortlist &amp; Private Notes"
        tone="indigo"
        actions={
          items.length > 0 ? (
            <Button asChild variant="outline" size="sm">
              <a href={getShortlistCsvUrl()}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Export Shortlist CSV ({items.length})
              </a>
            </Button>
          ) : null
        }
      />

      {banner ? <Alert variant={banner.type}>{banner.text}</Alert> : null}

      {comparedItems.length >= 2 ? (
        <Card className="border-indigo/30 bg-indigo/5">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo">
                Side-by-Side Comparison ({comparedItems.length} vendors)
              </p>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setCompareIds([])}
              >
                Clear Comparison
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {comparedItems.map((c) => (
                <div
                  key={c.id}
                  className="rounded border border-border-subtle bg-surface p-3 text-xs space-y-1"
                >
                  <p className="font-semibold text-charcoal">
                    {c.vendor?.supplierName}
                  </p>
                  <p className="text-muted">
                    {c.vendor?.city} &bull; {c.vendor?.category}
                  </p>
                  <p>
                    <strong>MOQ:</strong> {c.vendor?.moqNotes || "-"}
                  </p>
                  <p>
                    <strong>Your Quoted Rate:</strong> {c.quotedRate || "-"}
                  </p>
                  <p>
                    <strong>Sample:</strong> {c.sampleStatus}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          title="Your vendor shortlist is empty"
          description="Open the Suppliers directory to shortlist verified vendors, track sample status, and record private quoted rates."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {items.map((it) => {
            const d = drafts[it.vendorId] ?? {
              sampleStatus: it.sampleStatus,
              quotedRate: it.quotedRate ?? "",
              privateNotes: it.privateNotes ?? "",
            };
            const isCompared = compareIds.includes(it.vendorId);

            return (
              <Card key={it.id} className="card-hover-lift bg-surface">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="indigo">
                          {it.vendor?.category ?? "Vendor"}
                        </Badge>
                        {it.isPinned ? (
                          <Badge variant="champagne">Pinned</Badge>
                        ) : null}
                      </div>
                      <h2 className="text-xl font-semibold text-charcoal mt-1">
                        {it.vendor?.supplierName ?? "Vendor"}
                      </h2>
                      <p className="text-xs text-muted">
                        {it.vendor?.city ?? "India"}
                        {it.vendor?.phone ? ` • ${it.vendor.phone}` : ""}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant={it.isPinned ? "consultancy" : "outline"}
                      aria-label="Pin vendor"
                      onClick={() => void saveItem(it, !it.isPinned)}
                    >
                      <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField
                      label="Sample Status"
                      htmlFor={`ss-${it.vendorId}`}
                    >
                      <SelectField
                        id={`ss-${it.vendorId}`}
                        value={d.sampleStatus}
                        onValueChange={(next) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [it.vendorId]: {
                              ...d,
                              sampleStatus: next as SampleStatus,
                            },
                          }))
                        }
                        options={SAMPLE_STATUS_OPTIONS}
                      />
                    </FormField>

                    <FormField
                      label="Your Quoted Rate"
                      htmlFor={`qr-${it.vendorId}`}
                    >
                      <Input
                        id={`qr-${it.vendorId}`}
                        placeholder="e.g. ₹850/Kg MOQ 25Kg"
                        value={d.quotedRate}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [it.vendorId]: {
                              ...d,
                              quotedRate: e.target.value,
                            },
                          }))
                        }
                      />
                    </FormField>
                  </div>

                  <FormField
                    label="Private Notes (Only visible to you)"
                    htmlFor={`pn-${it.vendorId}`}
                  >
                    <Textarea
                      id={`pn-${it.vendorId}`}
                      rows={2}
                      placeholder="Track trial feedback, lead time, or payment terms..."
                      value={d.privateNotes}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [it.vendorId]: {
                            ...d,
                            privateNotes: e.target.value,
                          },
                        }))
                      }
                    />
                  </FormField>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="consultancy"
                        isLoading={busyId === it.vendorId}
                        onClick={() => void saveItem(it)}
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        Save
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={isCompared ? "primary" : "outline"}
                        onClick={() =>
                          setCompareIds((prev) =>
                            prev.includes(it.vendorId)
                              ? prev.filter((x) => x !== it.vendorId)
                              : [...prev, it.vendorId],
                          )
                        }
                      >
                        {isCompared ? "Comparing" : "Compare"}
                      </Button>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="locked"
                      disabled={busyId === it.vendorId}
                      onClick={() => void removeItem(it.vendorId)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

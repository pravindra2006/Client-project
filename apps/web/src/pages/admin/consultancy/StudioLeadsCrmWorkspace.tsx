import * as React from "react";
import {
  FileText,
  Kanban,
  List,
  MessageCircle,
  Plus,
  Save,
  Settings2,
} from "lucide-react";
import {
  buildWhatsAppLink,
  type ConsultancyLeadDto,
  type ConversionAnalyticsDto,
  type LeadPipelineStatus,
  type WhatsappTemplateItem,
} from "@devashish/shared";
import {
  createStudioQuotation,
  fetchStudioAnalytics,
  fetchStudioLeads,
  fetchWhatsappTemplates,
  saveWhatsappTemplates,
  updateStudioLeadNotes,
  updateStudioLeadStage,
} from "@/api";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  EmptyState,
  FormField,
  Input,
  SelectField,
  Sheet,
  SheetContent,
  SheetTitle,
  StatCard,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@/components/ui";
import {
  formatDateTimeInr,
  formatInr,
  getFriendlyErrorMessage,
} from "@/lib/utils";

const PIPELINE_STAGES: Array<{ value: LeadPipelineStatus; label: string }> = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "quoted", label: "Quoted" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];

export function StudioLeadsCrmWorkspace({
  onNotify,
  onError,
}: {
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [leads, setLeads] = React.useState<ConsultancyLeadDto[]>([]);
  const [analytics, setAnalytics] =
    React.useState<ConversionAnalyticsDto | null>(null);
  const [templates, setTemplates] = React.useState<WhatsappTemplateItem[]>([]);
  const [viewMode, setViewMode] = React.useState<"table" | "kanban">("table");
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [cityFilter, setCityFilter] = React.useState("");
  const [activeLead, setActiveLead] = React.useState<ConsultancyLeadDto | null>(
    null,
  );
  const [notesDraft, setNotesDraft] = React.useState("");
  const [selectedTplId, setSelectedTplId] = React.useState("");
  const [quoteTitle, setQuoteTitle] = React.useState("");
  const [quoteItemDesc, setQuoteItemDesc] = React.useState("");
  const [quoteAmountInr, setQuoteAmountInr] = React.useState("4999");
  const [tplDialogOpen, setTplDialogOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const loadCrm = React.useCallback(async () => {
    try {
      const [leadsRes, analyticsRes, tplRes] = await Promise.all([
        fetchStudioLeads(),
        fetchStudioAnalytics(),
        fetchWhatsappTemplates(),
      ]);
      setLeads(leadsRes.leads);
      setAnalytics(analyticsRes.analytics);
      setTemplates(tplRes.templates);
      if (tplRes.templates[0] && !selectedTplId) {
        setSelectedTplId(tplRes.templates[0].id);
      }
      if (activeLead) {
        const refreshed = leadsRes.leads.find((l) => l.id === activeLead.id);
        if (refreshed) {
          setActiveLead(refreshed);
          setNotesDraft(refreshed.internalNotes ?? "");
        }
      }
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Unable to load CRM leads."));
    }
  }, [activeLead, onError, selectedTplId]);

  React.useEffect(() => {
    void loadCrm();
  }, [loadCrm]);

  const cities = React.useMemo(
    () =>
      Array.from(
        new Set(
          leads.map((l) => l.city).filter((c): c is string => Boolean(c)),
        ),
      ).sort(),
    [leads],
  );

  const filteredLeads = leads.filter((l) => {
    if (statusFilter && l.status !== statusFilter) return false;
    if (cityFilter && l.city !== cityFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        l.name.toLowerCase().includes(q) ||
        l.referenceCode.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        (l.city ?? "").toLowerCase().includes(q) ||
        l.selections.some((s) => s.categoryName.toLowerCase().includes(q))
      );
    }
    return true;
  });

  function buildRenderedTemplate(
    tpl: WhatsappTemplateItem,
    lead: ConsultancyLeadDto,
  ): string {
    const servicesText =
      lead.selections.map((s) => s.categoryName).join(", ") ||
      "Consultancy Services";
    return tpl.messageTemplate
      .replace(/\{\{name\}\}/g, lead.name)
      .replace(/\{\{ref\}\}/g, lead.referenceCode)
      .replace(/\{\{services\}\}/g, servicesText)
      .replace(/\{\{city\}\}/g, lead.city || "India");
  }

  async function handleStageChange(
    leadId: string,
    nextStatus: LeadPipelineStatus,
  ) {
    setBusy(true);
    try {
      await updateStudioLeadStage(leadId, nextStatus);
      onNotify(`Lead moved to ${nextStatus}.`);
      await loadCrm();
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Unable to update stage."));
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveNotes() {
    if (!activeLead) return;
    setBusy(true);
    try {
      await updateStudioLeadNotes(activeLead.id, notesDraft);
      onNotify("Internal notes saved.");
      await loadCrm();
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Unable to save notes."));
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateQuotation() {
    if (!activeLead) return;
    if (quoteTitle.trim().length < 2 || quoteItemDesc.trim().length < 2) {
      onError("Enter quotation title and line item description.");
      return;
    }
    const paise = Math.round(Number(quoteAmountInr) * 100);
    if (!Number.isFinite(paise) || paise < 0) {
      onError("Enter a valid INR amount.");
      return;
    }
    setBusy(true);
    try {
      await createStudioQuotation(activeLead.id, {
        title: quoteTitle.trim(),
        items: [
          {
            description: quoteItemDesc.trim(),
            quantityLabel: "1 Package / Engagement",
            amountPaise: paise,
          },
        ],
      });
      setQuoteTitle("");
      setQuoteItemDesc("");
      onNotify("Quotation created and lead stage updated to Quoted.");
      await loadCrm();
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Unable to create quotation."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Conversion Analytics Snapshot */}
      {analytics ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Consultancy Leads"
            value={analytics.totalLeads}
            tone="indigo"
          />
          <StatCard
            label="Quoted Leads"
            value={`${analytics.quotedLeads} (${analytics.leadToQuoteRatePct}%)`}
          />
          <StatCard
            label="Won Conversions"
            value={`${analytics.wonLeads} (${analytics.leadToWonRatePct}%)`}
            tone="champagne"
          />
          <StatCard
            label="Top Demanded Category"
            value={analytics.topCategories[0]?.categorySlug ?? "None yet"}
          />
        </div>
      ) : null}

      {/* Filter & View Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <Input
            aria-label="Search leads"
            placeholder="Search name, ref code, phone, city, or service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="sm:w-64"
          />
          <SelectField
            ariaLabel="Filter by stage"
            value={statusFilter}
            onValueChange={setStatusFilter}
            className="sm:w-40"
            options={[
              { value: "", label: "All Stages" },
              ...PIPELINE_STAGES.map((s) => ({
                value: s.value,
                label: s.label,
              })),
            ]}
          />
          <SelectField
            ariaLabel="Filter by city"
            value={cityFilter}
            onValueChange={setCityFilter}
            className="sm:w-40"
            options={[
              { value: "", label: `All Cities (${cities.length})` },
              ...cities.map((c) => ({ value: c, label: c })),
            ]}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setTplDialogOpen(true)}
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            WhatsApp Templates
          </Button>
          <Button
            type="button"
            size="sm"
            variant={viewMode === "table" ? "consultancy" : "outline"}
            onClick={() => setViewMode("table")}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            Table
          </Button>
          <Button
            type="button"
            size="sm"
            variant={viewMode === "kanban" ? "consultancy" : "outline"}
            onClick={() => setViewMode("kanban")}
          >
            <Kanban className="h-3.5 w-3.5" aria-hidden="true" />
            Kanban
          </Button>
        </div>
      </div>

      {filteredLeads.length === 0 ? (
        <EmptyState
          title="No consultancy leads match your filter"
          description="Leads submitted from /consultancy will appear here."
        />
      ) : viewMode === "table" ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ref &amp; Buyer</TableHead>
              <TableHead>Services Selected</TableHead>
              <TableHead>City &amp; Stage</TableHead>
              <TableHead>Pipeline</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLeads.map((lead) => (
              <TableRow key={lead.id}>
                <TableCell>
                  <p className="font-mono text-[11px] text-indigo">
                    {lead.referenceCode}
                  </p>
                  <p className="font-semibold text-sm">{lead.name}</p>
                  <p className="text-xs text-muted">{lead.phone}</p>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1 max-w-xs">
                    {lead.selections.map((s) => (
                      <Badge key={s.id} variant="outline">
                        {s.categoryName}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-xs">
                  <p>{lead.city || "-"}</p>
                  <p className="text-muted">{lead.businessStage || "-"}</p>
                </TableCell>
                <TableCell>
                  <StatusBadge status={lead.status} />
                </TableCell>
                <TableCell className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setActiveLead(lead);
                      setNotesDraft(lead.internalNotes ?? "");
                    }}
                  >
                    Open CRM
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {PIPELINE_STAGES.map((stage) => {
            const stageLeads = filteredLeads.filter(
              (l) => l.status === stage.value,
            );
            return (
              <Card key={stage.value} className="bg-ivory">
                <CardContent className="p-3 space-y-3">
                  <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-indigo">
                      {stage.label}
                    </span>
                    <Badge variant="outline">{stageLeads.length}</Badge>
                  </div>
                  <div className="space-y-2">
                    {stageLeads.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => {
                          setActiveLead(l);
                          setNotesDraft(l.internalNotes ?? "");
                        }}
                        className="w-full text-left rounded-md border border-border-subtle bg-surface p-2.5 space-y-1 hover:border-indigo cursor-pointer"
                      >
                        <p className="font-mono text-[10px] text-indigo">
                          {l.referenceCode}
                        </p>
                        <p className="font-semibold text-xs text-charcoal">
                          {l.name}
                        </p>
                        <p className="text-[11px] text-muted">
                          {l.city || "India"} &bull; {l.selections.length}{" "}
                          services
                        </p>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Lead Detail Drawer */}
      <Sheet
        open={Boolean(activeLead)}
        onOpenChange={(open) => {
          if (!open) setActiveLead(null);
        }}
      >
        <SheetContent
          side="right"
          className="p-6 overflow-y-auto space-y-5 max-w-lg"
        >
          <SheetTitle>
            {activeLead
              ? `${activeLead.name} (${activeLead.referenceCode})`
              : "Lead"}
          </SheetTitle>
          {activeLead ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 text-xs rounded-md bg-ivory p-3 border border-border-subtle">
                <div>
                  <p className="text-muted">Phone</p>
                  <p className="font-semibold">{activeLead.phone}</p>
                </div>
                <div>
                  <p className="text-muted">City</p>
                  <p className="font-semibold">{activeLead.city || "-"}</p>
                </div>
                <div>
                  <p className="text-muted">Business Stage</p>
                  <p className="font-semibold">
                    {activeLead.businessStage || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Created</p>
                  <p className="font-semibold">
                    {formatDateTimeInr(activeLead.createdAt)}
                  </p>
                </div>
              </div>

              <FormField label="Pipeline Stage" htmlFor="crm-stage">
                <SelectField
                  id="crm-stage"
                  value={activeLead.status}
                  disabled={busy}
                  onValueChange={(next) =>
                    void handleStageChange(
                      activeLead.id,
                      next as LeadPipelineStatus,
                    )
                  }
                  options={PIPELINE_STAGES}
                />
              </FormField>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-charcoal">
                  Selected Services
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeLead.selections.map((s) => (
                    <Badge key={s.id} variant="indigo">
                      {s.categoryName}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* WhatsApp Follow-Up Template Launcher */}
              {templates.length > 0 ? (
                <div className="rounded-md border border-border-subtle bg-champagne-soft/30 p-3 space-y-2.5">
                  <p className="text-xs font-semibold text-charcoal">
                    WhatsApp Follow-Up Template
                  </p>
                  <SelectField
                    ariaLabel="Select WhatsApp template"
                    value={selectedTplId || templates[0]!.id}
                    onValueChange={setSelectedTplId}
                    options={templates.map((t) => ({
                      value: t.id,
                      label: t.label,
                    }))}
                  />
                  {(() => {
                    const tpl =
                      templates.find((t) => t.id === selectedTplId) ??
                      templates[0]!;
                    const msg = buildRenderedTemplate(tpl, activeLead);
                    const waUrl = buildWhatsAppLink(
                      activeLead.whatsapp || activeLead.phone,
                      { skipDefaultGreeting: true, customMessage: msg },
                    );
                    return (
                      <>
                        <p className="text-[11px] text-muted bg-surface p-2 rounded border border-border-subtle">
                          {msg}
                        </p>
                        {waUrl ? (
                          <Button
                            asChild
                            variant="consultancy"
                            size="sm"
                            className="w-full"
                          >
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <MessageCircle
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Send Template on WhatsApp
                            </a>
                          </Button>
                        ) : null}
                      </>
                    );
                  })()}
                </div>
              ) : null}

              {/* Internal Notes */}
              <div className="space-y-2">
                <FormField label="Internal CRM Notes" htmlFor="crm-notes">
                  <Textarea
                    id="crm-notes"
                    rows={3}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                  />
                </FormField>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isLoading={busy}
                  onClick={() => void handleSaveNotes()}
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  Save Notes
                </Button>
              </div>

              {/* Quotation Builder */}
              <div className="rounded-md border border-border-subtle p-3 space-y-3">
                <p className="text-xs font-semibold flex items-center gap-1.5 text-charcoal">
                  <FileText className="h-3.5 w-3.5 text-indigo" />
                  Create Quotation
                </p>
                <Input
                  aria-label="Quotation title"
                  placeholder="Title (e.g. Custom Packaging & Fragrance Setup)"
                  value={quoteTitle}
                  onChange={(e) => setQuoteTitle(e.target.value)}
                />
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    aria-label="Line item description"
                    placeholder="Item description"
                    className="col-span-2"
                    value={quoteItemDesc}
                    onChange={(e) => setQuoteItemDesc(e.target.value)}
                  />
                  <Input
                    aria-label="Amount INR"
                    type="number"
                    placeholder="INR"
                    value={quoteAmountInr}
                    onChange={(e) => setQuoteAmountInr(e.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="consultancy"
                  isLoading={busy}
                  onClick={() => void handleCreateQuotation()}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Send Quotation
                </Button>

                {(activeLead.quotations ?? []).length > 0 ? (
                  <div className="space-y-1.5 border-t border-border-subtle pt-2">
                    {activeLead.quotations!.map((q) => (
                      <div
                        key={q.id}
                        className="flex items-center justify-between text-xs bg-ivory p-2 rounded"
                      >
                        <span>
                          <strong>{q.quoteNumber}</strong> — {q.title}
                        </span>
                        <span className="font-mono font-semibold">
                          {formatInr(q.totalPaise / 100)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Status History */}
              {(activeLead.statusHistory ?? []).length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-charcoal">
                    Status History
                  </p>
                  <div className="space-y-1">
                    {activeLead.statusHistory!.map((h) => (
                      <p key={h.id} className="text-[11px] text-muted">
                        {h.fromStatus ? `${h.fromStatus} → ` : ""}
                        <strong>{h.toStatus}</strong> &bull;{" "}
                        {formatDateTimeInr(h.createdAt)}
                        {h.note ? ` (${h.note})` : ""}
                      </p>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* WhatsApp Templates Editor Modal */}
      <Dialog open={tplDialogOpen} onOpenChange={setTplDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit WhatsApp Follow-Up Templates</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-xs text-muted">
              Available variables: <code>{"{{name}}"}</code>,{" "}
              <code>{"{{ref}}"}</code>, <code>{"{{services}}"}</code>,{" "}
              <code>{"{{city}}"}</code>
            </p>
            {templates.map((tpl, idx) => (
              <div
                key={tpl.id}
                className="space-y-2 rounded border border-border-subtle p-3"
              >
                <Input
                  aria-label={`Template ${idx + 1} label`}
                  value={tpl.label}
                  onChange={(e) =>
                    setTemplates((prev) =>
                      prev.map((t) =>
                        t.id === tpl.id ? { ...t, label: e.target.value } : t,
                      ),
                    )
                  }
                />
                <Textarea
                  aria-label={`Template ${idx + 1} message`}
                  rows={2}
                  value={tpl.messageTemplate}
                  onChange={(e) =>
                    setTemplates((prev) =>
                      prev.map((t) =>
                        t.id === tpl.id
                          ? { ...t, messageTemplate: e.target.value }
                          : t,
                      ),
                    )
                  }
                />
              </div>
            ))}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setTplDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="consultancy"
                isLoading={busy}
                onClick={async () => {
                  await saveWhatsappTemplates(templates);
                  setTplDialogOpen(false);
                  onNotify("WhatsApp templates updated.");
                }}
              >
                Save Templates
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

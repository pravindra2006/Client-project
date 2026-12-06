import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  History,
  Monitor,
  Plus,
  Rocket,
  RotateCcw,
  Save,
  Smartphone,
  Trash2,
} from "lucide-react";
import type {
  ConsultancyFormConfig,
  ConsultancyPageStateDto,
  ConsultancySection,
  ConsultancySectionType,
  ServiceCategoryDto,
} from "@devashish/shared";
import {
  fetchStudioBlocks,
  publishStudioDraft,
  reorderStudioBlocks,
  rollbackStudioRevision,
  saveStudioDraft,
} from "@/api";
import { makeConsultancyUid, reorderList } from "@/components/consultancy";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormField,
  Input,
  SelectField,
  Sheet,
  SheetContent,
  SheetTitle,
  StatusBadge,
  Textarea,
} from "@/components/ui";
import { formatDateTimeInr, getFriendlyErrorMessage } from "@/lib/utils";
import { ConsultancyFormBuilderTab } from "./ConsultancyFormBuilderTab";

const SECTION_LABELS: Record<ConsultancySectionType, string> = {
  hero: "Hero Banner",
  vendor_categories: "Service Selector Grid",
  services_catalog: "Services Catalog",
  consultancy_form: "Consultancy Quote Form",
  directory_ledger: "Match Preview Table",
  plans: "Pricing & Plans",
  checklist: "How It Works / Steps",
  faq: "FAQ Accordion",
  rich_text: "Trust / Info Block",
  cta_banner: "CTA Banner",
};

export function StudioPageFormWorkspace({
  categories,
  onNotify,
  onError,
}: {
  categories: ServiceCategoryDto[];
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [page, setPage] = React.useState<ConsultancyPageStateDto | null>(null);
  const [blocks, setBlocks] = React.useState<ConsultancySection[]>([]);
  const [formCfg, setFormCfg] = React.useState<ConsultancyFormConfig>({
    fields: [],
  });
  const [previewMode, setPreviewMode] = React.useState<"desktop" | "mobile">(
    "desktop",
  );
  const [leftTab, setLeftTab] = React.useState<"sections" | "form" | "history">(
    "sections",
  );
  const [editingBlock, setEditingBlock] =
    React.useState<ConsultancySection | null>(null);
  const [dragIdx, setDragIdx] = React.useState<number | null>(null);
  const [newBlockType, setNewBlockType] =
    React.useState<ConsultancySectionType>("checklist");
  const [changelog, setChangelog] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const loadPage = React.useCallback(async () => {
    try {
      const res = await fetchStudioBlocks();
      setPage(res.page);
      setBlocks(
        [...res.page.draftBlocksJson].sort((a, b) => a.sortOrder - b.sortOrder),
      );
      setFormCfg(res.page.draftFormJson ?? { fields: [] });
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Unable to load Page Studio."));
    }
  }, [onError]);

  React.useEffect(() => {
    void loadPage();
  }, [loadPage]);

  async function handleSaveDraft(
    nextBlocks: ConsultancySection[] = blocks,
    nextForm: ConsultancyFormConfig = formCfg,
    message = "Draft saved.",
  ) {
    if (!page) return;
    setBusy(true);
    try {
      const res = await saveStudioDraft({
        expectedDraftVersion: page.draftVersion,
        blocksJson: nextBlocks,
        formJson: nextForm as unknown as Record<string, unknown>,
      });
      setPage(res.page);
      setBlocks(
        [...res.page.draftBlocksJson].sort((a, b) => a.sortOrder - b.sortOrder),
      );
      setFormCfg(res.page.draftFormJson ?? { fields: [] });
      onNotify(message);
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Unable to save draft."));
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish() {
    setBusy(true);
    try {
      await saveStudioDraft({
        expectedDraftVersion: page?.draftVersion,
        blocksJson: blocks,
        formJson: formCfg as unknown as Record<string, unknown>,
      });
      const res = await publishStudioDraft(changelog);
      setPage(res.page);
      setChangelog("");
      onNotify(`Published v${res.revision.version} live!`);
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Unable to publish changes."));
    } finally {
      setBusy(false);
    }
  }

  async function handleRollback(revisionId: string) {
    setBusy(true);
    try {
      const res = await rollbackStudioRevision(revisionId);
      setPage(res.page);
      setBlocks(
        [...res.page.draftBlocksJson].sort((a, b) => a.sortOrder - b.sortOrder),
      );
      setFormCfg(res.page.draftFormJson ?? { fields: [] });
      onNotify("Rolled back live page and draft to selected revision.");
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Rollback failed."));
    } finally {
      setBusy(false);
    }
  }

  async function handleDropReorder(targetIndex: number) {
    if (dragIdx === null || dragIdx === targetIndex) {
      setDragIdx(null);
      return;
    }
    const copy = [...blocks];
    const [moved] = copy.splice(dragIdx, 1);
    if (!moved) return;
    copy.splice(targetIndex, 0, moved);
    const renumbered = copy.map((b, i) => ({ ...b, sortOrder: i + 1 }));
    setBlocks(renumbered);
    setDragIdx(null);

    if (!page) return;
    try {
      const res = await reorderStudioBlocks({
        orderedIds: renumbered.map((b) => b.id),
        expectedDraftVersion: page.draftVersion,
      });
      setPage(res.page);
      onNotify("Section order updated in draft.");
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Unable to reorder sections."));
    }
  }

  function addSection(type: ConsultancySectionType) {
    const created: ConsultancySection = {
      id: makeConsultancyUid("sec"),
      type,
      eyebrow: "Section Tag",
      title: SECTION_LABELS[type],
      subtitle: "",
      tone: type === "hero" || type === "cta_banner" ? "indigo" : "surface",
      isVisible: true,
      sortOrder: blocks.length + 1,
      ...(type === "checklist"
        ? {
            items: [
              {
                id: makeConsultancyUid("chk"),
                badge: "Step 01",
                title: "First Step",
                description: "Describe this step.",
                isVisible: true,
              },
            ],
          }
        : {}),
      ...(type === "faq"
        ? {
            faqs: [
              {
                id: makeConsultancyUid("faq"),
                question: "Sample question?",
                answer: "Helpful answer.",
                isVisible: true,
              },
            ],
          }
        : {}),
    };
    const next = [...blocks, created];
    setBlocks(next);
    setEditingBlock(created);
    void handleSaveDraft(
      next,
      formCfg,
      `Added ${SECTION_LABELS[type]} to draft.`,
    );
  }

  const publishedRev = page?.revisions.find(
    (r) => r.id === page.publishedRevisionId,
  );

  return (
    <div className="space-y-4">
      {/* Top Draft / Publish Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo/20 bg-surface p-4">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="indigo">Draft v{page?.draftVersion ?? 1}</Badge>
            {publishedRev ? (
              <Badge variant="success">
                Live: v{publishedRev.version} (
                {formatDateTimeInr(publishedRev.publishedAt)})
              </Badge>
            ) : null}
          </div>
          <p className="text-xs text-muted">
            Edits save to Draft safely without changing the live website until
            you click Publish Live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <a
              href="/consultancy?preview=draft"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Preview Draft
            </a>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={busy}
            onClick={() => void handleSaveDraft()}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Draft
          </Button>
          <Input
            aria-label="Publish release note"
            placeholder="Release note (optional)"
            value={changelog}
            onChange={(e) => setChangelog(e.target.value)}
            className="h-8 w-44 text-xs"
          />
          <Button
            type="button"
            variant="consultancy"
            size="sm"
            isLoading={busy}
            onClick={() => void handlePublish()}
          >
            <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
            Publish Live
          </Button>
        </div>
      </div>

      {/* Split-Screen Visual Studio: Left ~35% (4 cols) | Right ~65% (8 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT PANE: Sections, Form & History */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4">
          <div className="flex gap-1 rounded-md border border-border-subtle bg-ivory p-1">
            {(
              [
                ["sections", `Sections (${blocks.length})`],
                ["form", `Form (${formCfg.fields?.length ?? 0})`],
                ["history", `Revisions (${page?.revisions.length ?? 0})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setLeftTab(k)}
                className={`flex-1 rounded px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  leftTab === k
                    ? "bg-indigo text-surface"
                    : "text-charcoal hover:bg-champagne-soft"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {leftTab === "sections" ? (
            <div className="space-y-3">
              <div className="flex gap-2">
                <SelectField
                  ariaLabel="New section type"
                  value={newBlockType}
                  onValueChange={(v) =>
                    setNewBlockType(v as ConsultancySectionType)
                  }
                  options={Object.entries(SECTION_LABELS).map(
                    ([value, label]) => ({ value, label }),
                  )}
                />
                <Button
                  type="button"
                  variant="consultancy"
                  size="sm"
                  onClick={() => addSection(newBlockType)}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" /> Add
                </Button>
              </div>

              <div className="space-y-2">
                {blocks.map((sec, idx) => {
                  const visible = sec.isVisible !== false;
                  return (
                    <div
                      key={sec.id}
                      draggable
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => void handleDropReorder(idx)}
                      className={`rounded-lg border p-3 space-y-2 transition-colors ${
                        visible
                          ? "bg-surface border-border-subtle"
                          : "bg-ivory border-dashed opacity-70"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <GripVertical
                            className="h-4 w-4 text-muted shrink-0 mt-0.5 cursor-grab"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo">
                              {SECTION_LABELS[sec.type]}
                            </p>
                            <p className="text-sm font-semibold text-charcoal truncate">
                              {sec.title}
                            </p>
                          </div>
                        </div>
                        <StatusBadge
                          status={visible ? "active" : "revoked"}
                          label={visible ? "On" : "Hidden"}
                        />
                      </div>

                      <div className="flex flex-wrap gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={idx === 0}
                          aria-label={`Move ${sec.title} up`}
                          onClick={() => {
                            const next = reorderList(blocks, idx, -1);
                            setBlocks(next);
                          }}
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={idx === blocks.length - 1}
                          aria-label={`Move ${sec.title} down`}
                          onClick={() => {
                            const next = reorderList(blocks, idx, 1);
                            setBlocks(next);
                          }}
                        >
                          <ArrowDown
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingBlock(sec)}
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setBlocks((prev) =>
                              prev.map((b) =>
                                b.id === sec.id
                                  ? { ...b, isVisible: !visible }
                                  : b,
                              ),
                            )
                          }
                        >
                          {visible ? (
                            <EyeOff
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="locked"
                          size="sm"
                          aria-label={`Remove ${sec.title}`}
                          onClick={() =>
                            setBlocks((prev) =>
                              prev.filter((b) => b.id !== sec.id),
                            )
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {leftTab === "form" ? (
            <ConsultancyFormBuilderTab
              config={{ formConfig: formCfg }}
              onSaveConfig={async (nextCfg, msg) => {
                const updatedForm = nextCfg.formConfig ?? { fields: [] };
                setFormCfg(updatedForm);
                await handleSaveDraft(blocks, updatedForm, msg);
                return true;
              }}
            />
          ) : null}

          {leftTab === "history" ? (
            <div className="space-y-2.5">
              {(page?.revisions ?? []).map((rev) => {
                const isLive = rev.id === page?.publishedRevisionId;
                return (
                  <Card key={rev.id} className="bg-surface">
                    <CardContent className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <History
                            className="h-3.5 w-3.5 text-indigo"
                            aria-hidden="true"
                          />
                          <span className="font-semibold text-xs">
                            Version {rev.version}
                          </span>
                          {isLive ? (
                            <Badge variant="success">Currently Live</Badge>
                          ) : null}
                        </div>
                        {!isLive ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleRollback(rev.id)}
                          >
                            <RotateCcw
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Rollback
                          </Button>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted">
                        {rev.changelog || "Published snapshot"} &bull;{" "}
                        {formatDateTimeInr(rev.publishedAt)}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* RIGHT PANE: LIVE VISUAL PREVIEW */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-3">
          <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-surface px-4 py-2.5">
            <p className="text-xs font-semibold text-charcoal">
              Live Draft Preview (
              {blocks.filter((b) => b.isVisible !== false).length} visible
              sections)
            </p>
            <div className="flex gap-1">
              <Button
                type="button"
                size="sm"
                variant={previewMode === "desktop" ? "consultancy" : "outline"}
                onClick={() => setPreviewMode("desktop")}
              >
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                Desktop
              </Button>
              <Button
                type="button"
                size="sm"
                variant={previewMode === "mobile" ? "consultancy" : "outline"}
                onClick={() => setPreviewMode("mobile")}
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                Mobile
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-border-subtle bg-ivory p-4">
            <div
              className={`mx-auto rounded-lg border border-border-subtle bg-surface shadow-sm overflow-hidden transition-all ${
                previewMode === "mobile" ? "max-w-[390px]" : "w-full"
              }`}
            >
              {blocks
                .filter((b) => b.isVisible !== false)
                .map((b) => (
                  <div
                    key={b.id}
                    onClick={() => setEditingBlock(b)}
                    className={`cursor-pointer border-b border-border-subtle p-5 transition-colors hover:ring-2 hover:ring-inset hover:ring-indigo/40 ${
                      b.tone === "indigo"
                        ? "bg-indigo text-surface"
                        : b.tone === "champagne"
                          ? "bg-champagne-soft/60"
                          : b.tone === "ivory"
                            ? "bg-ivory"
                            : "bg-surface"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
                        {SECTION_LABELS[b.type]}
                      </span>
                      <span className="text-[10px] underline opacity-75">
                        Click to edit
                      </span>
                    </div>
                    <h3 className="font-serif text-xl font-semibold">
                      {b.title}
                    </h3>
                    {b.subtitle ? (
                      <p className="text-xs opacity-80 mt-1">{b.subtitle}</p>
                    ) : null}
                    {b.type === "vendor_categories" ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {categories.slice(0, 6).map((c) => (
                          <Badge key={c.id} variant="outline">
                            {c.shortTag || c.name} ({c.verifiedVendorCount})
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                    {b.type === "consultancy_form" ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {(formCfg.fields ?? [])
                          .filter((f) => f.isVisible !== false)
                          .map((f) => (
                            <Badge key={f.id} variant="indigo">
                              <Check className="h-3 w-3" aria-hidden="true" />
                              {f.label}
                            </Badge>
                          ))}
                      </div>
                    ) : null}
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* Accessible Drawer for Detailed Section Editing */}
      <Sheet
        open={Boolean(editingBlock)}
        onOpenChange={(open) => {
          if (!open) setEditingBlock(null);
        }}
      >
        <SheetContent side="right" className="p-6 overflow-y-auto space-y-4">
          <SheetTitle>
            Edit Section:{" "}
            {editingBlock ? SECTION_LABELS[editingBlock.type] : ""}
          </SheetTitle>
          {editingBlock ? (
            <div className="space-y-4">
              <FormField label="Small Tag" htmlFor="ed-eye">
                <Input
                  id="ed-eye"
                  value={editingBlock.eyebrow ?? ""}
                  onChange={(e) =>
                    setEditingBlock({
                      ...editingBlock,
                      eyebrow: e.target.value,
                    })
                  }
                />
              </FormField>
              <FormField label="Heading" htmlFor="ed-title">
                <Input
                  id="ed-title"
                  value={editingBlock.title}
                  onChange={(e) =>
                    setEditingBlock({ ...editingBlock, title: e.target.value })
                  }
                />
              </FormField>
              <FormField label="Description" htmlFor="ed-sub">
                <Textarea
                  id="ed-sub"
                  rows={3}
                  value={editingBlock.subtitle ?? ""}
                  onChange={(e) =>
                    setEditingBlock({
                      ...editingBlock,
                      subtitle: e.target.value,
                    })
                  }
                />
              </FormField>
              <FormField label="Background Tone" htmlFor="ed-tone">
                <SelectField
                  id="ed-tone"
                  value={editingBlock.tone ?? "surface"}
                  onValueChange={(t) =>
                    setEditingBlock({
                      ...editingBlock,
                      tone: t as ConsultancySection["tone"],
                    })
                  }
                  options={[
                    { value: "surface", label: "White" },
                    { value: "ivory", label: "Warm Ivory" },
                    { value: "champagne", label: "Champagne Soft" },
                    { value: "indigo", label: "Consultancy Indigo" },
                  ]}
                />
              </FormField>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <Checkbox
                  checked={editingBlock.isVisible !== false}
                  onChange={(e) =>
                    setEditingBlock({
                      ...editingBlock,
                      isVisible: e.target.checked,
                    })
                  }
                />
                Visible on page
              </label>

              <Alert variant="info">
                Changes save to Draft first. Click &ldquo;Publish Live&rdquo; in
                the top bar when ready for visitors.
              </Alert>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingBlock(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="consultancy"
                  onClick={() => {
                    const nextBlocks = blocks.map((b) =>
                      b.id === editingBlock.id ? editingBlock : b,
                    );
                    setBlocks(nextBlocks);
                    setEditingBlock(null);
                    void handleSaveDraft(
                      nextBlocks,
                      formCfg,
                      `Updated "${editingBlock.title}" in draft.`,
                    );
                  }}
                >
                  Apply &amp; Save Draft
                </Button>
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

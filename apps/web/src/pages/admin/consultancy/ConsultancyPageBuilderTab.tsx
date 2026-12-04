import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import type {
  ConsultancyChecklistItem,
  ConsultancyConfigSettings,
  ConsultancyFaqItem,
  ConsultancySection,
  ConsultancySectionType,
} from "@devashish/shared";
import { makeConsultancyUid, reorderList } from "@/components/consultancy";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  FormField,
  Input,
  SelectField,
  StatusBadge,
  Textarea,
} from "@/components/ui";

const SECTION_TYPE_LABELS: Record<ConsultancySectionType, string> = {
  hero: "Hero Banner & Benefits",
  vendor_categories: "Vendor & Service Categories Grid",
  consultancy_form: "Consultancy Intake & Checkboxes Form",
  directory_ledger: "City Directory Preview Table",
  plans: "Membership Plans Grid",
  checklist: "Steps / Highlights Checklist",
  faq: "FAQ Accordion",
  rich_text: "Custom Info / Text Block",
  cta_banner: "Call-To-Action Banner",
};

function createNewSection(
  type: ConsultancySectionType,
  order: number,
): ConsultancySection {
  const id = makeConsultancyUid("sec");
  const base: ConsultancySection = {
    id,
    type,
    eyebrow: "Consultancy Section",
    title: SECTION_TYPE_LABELS[type],
    subtitle: "",
    tone: type === "hero" || type === "cta_banner" ? "indigo" : "surface",
    isVisible: true,
    sortOrder: order,
  };

  if (type === "hero") {
    return {
      ...base,
      eyebrow: "B2B Trade Network • All-India Coverage",
      title: "Direct Supplier Contacts & Business Consultancy by City",
      subtitle:
        "Connect with verified manufacturers, packaging printers, coating units, bamboo stick mills, social media handlers, and website developers.",
      primaryCtaLabel: "Request Custom Consultancy",
      primaryCtaHref: "#consultancy-form",
      secondaryCtaLabel: "View Membership Plans",
      secondaryCtaHref: "#plans",
    };
  }
  if (type === "vendor_categories") {
    return {
      ...base,
      eyebrow: "Ecosystem Services",
      title: "Vendor & Service Categories",
      tone: "ivory",
      categoryDisplay: {
        showVendorCounts: true,
        showHighlights: true,
        showSelectAction: true,
        columns: 3,
      },
    };
  }
  if (type === "directory_ledger") {
    return {
      ...base,
      eyebrow: "Sample Directory Ledger",
      title: "City Coverage & Vendor Preview",
      tone: "ivory",
      ledgerColumns: {
        showCity: true,
        showCategory: true,
        showSpecialty: true,
        showContact: true,
        showVerifiedBadge: false,
        showCityFilter: true,
        showCategoryFilter: true,
      },
    };
  }
  if (type === "checklist") {
    return {
      ...base,
      eyebrow: "Key Highlights",
      title: "New Checklist Section",
      items: [
        {
          id: makeConsultancyUid("chk"),
          badge: "01",
          title: "First Highlight Item",
          description: "Describe what clients receive in this step.",
          isVisible: true,
        },
      ],
    };
  }
  if (type === "faq") {
    return {
      ...base,
      eyebrow: "Questions & Answers",
      title: "Frequently Asked Questions",
      tone: "ivory",
      faqs: [
        {
          id: makeConsultancyUid("faq"),
          question: "Add your question here?",
          answer: "Provide a clear, helpful answer.",
          isVisible: true,
        },
      ],
    };
  }
  if (type === "rich_text") {
    return {
      ...base,
      eyebrow: "Important Information",
      title: "Custom Information Block",
      body: "Write any custom guidance, terms, turnaround notes, or announcement here.",
    };
  }
  if (type === "cta_banner") {
    return {
      ...base,
      eyebrow: "Direct Advisory",
      title: "Need Custom Sourcing or Brand Launch Help?",
      subtitle:
        "Book a 1-on-1 strategy session or submit your vendor checklist.",
      primaryCtaLabel: "Open Consultancy Form",
      primaryCtaHref: "#consultancy-form",
      secondaryCtaLabel: "View Plans",
      secondaryCtaHref: "#plans",
    };
  }
  return base;
}

export function ConsultancyPageBuilderTab({
  initialConfig,
  onSaveConfig,
  onJumpToTab,
}: {
  initialConfig: ConsultancyConfigSettings;
  onSaveConfig: (
    nextConfig: ConsultancyConfigSettings,
    message: string,
  ) => Promise<boolean>;
  onJumpToTab: (tab: string) => void;
}) {
  const [cfg, setCfg] =
    React.useState<ConsultancyConfigSettings>(initialConfig);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [newSectionType, setNewSectionType] =
    React.useState<ConsultancySectionType>("checklist");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setCfg(initialConfig);
  }, [initialConfig]);

  const sections = React.useMemo(
    () => [...(cfg.sections ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [cfg.sections],
  );
  const benefitsList = cfg.benefitsList ?? [];

  async function persistConfig(
    next: ConsultancyConfigSettings,
    message: string,
  ): Promise<boolean> {
    // Keep legacy scalar properties synced with hero / ledger / plans sections
    const heroSec = next.sections?.find((s) => s.type === "hero");
    const ledgerSec = next.sections?.find((s) => s.type === "directory_ledger");
    const plansSec = next.sections?.find((s) => s.type === "plans");

    const synced: ConsultancyConfigSettings = {
      ...next,
      benefitsList: (next.benefitsList ?? [])
        .map((s) => s.trim())
        .filter(Boolean),
      ...(heroSec
        ? {
            heroEyebrow: heroSec.eyebrow,
            heroHeadline: heroSec.title,
            heroSubheadline: heroSec.subtitle,
            heroPrimaryCtaLabel: heroSec.primaryCtaLabel,
            heroSecondaryCtaLabel: heroSec.secondaryCtaLabel,
          }
        : {}),
      ...(ledgerSec
        ? {
            ledgerEyebrow: ledgerSec.eyebrow,
            ledgerHeading: ledgerSec.title,
          }
        : {}),
      ...(plansSec
        ? {
            plansEyebrow: plansSec.eyebrow,
            plansHeading: plansSec.title,
          }
        : {}),
    };

    setCfg(synced);
    setSaving(true);
    try {
      return await onSaveConfig(synced, message);
    } finally {
      setSaving(false);
    }
  }

  function updateSectionLocal(id: string, patch: Partial<ConsultancySection>) {
    setCfg((prev) => ({
      ...prev,
      sections: (prev.sections ?? []).map((s) =>
        s.id === id ? { ...s, ...patch } : s,
      ),
    }));
  }

  function addSection(type: ConsultancySectionType) {
    const created = createNewSection(type, sections.length + 1);
    const nextCfg: ConsultancyConfigSettings = {
      ...cfg,
      sections: [...sections, created],
    };
    setExpandedId(created.id);
    void persistConfig(
      nextCfg,
      `Added "${SECTION_TYPE_LABELS[type]}" section.`,
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo/20 bg-indigo/5 p-4">
        <div>
          <p className="font-semibold text-sm text-charcoal">
            Live Consultancy Page Builder
          </p>
          <p className="text-xs text-muted">
            Add new sections, edit every heading/button/column, hide sections
            temporarily, or delete old sections completely.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="/consultancy" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Open
              /consultancy
            </a>
          </Button>
          <Button
            variant="consultancy"
            size="sm"
            isLoading={saving}
            onClick={() =>
              void persistConfig(cfg, "All consultancy page settings saved.")
            }
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" /> Save All
            Settings
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add New Section to Consultancy Page</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <FormField
            label="Choose Section Type"
            htmlFor="pb-new-type"
            className="sm:w-80"
          >
            <SelectField
              id="pb-new-type"
              value={newSectionType}
              onValueChange={(v) =>
                setNewSectionType(v as ConsultancySectionType)
              }
              options={Object.entries(SECTION_TYPE_LABELS).map(
                ([value, label]) => ({ value, label }),
              )}
            />
          </FormField>
          <Button
            type="button"
            variant="consultancy"
            disabled={saving}
            onClick={() => addSection(newSectionType)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Add Section
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="font-serif text-xl font-semibold text-charcoal">
          Consultancy Page Sections ({sections.length})
        </h2>

        {sections.map((sec, idx) => {
          const isExpanded = expandedId === sec.id;
          const visible = sec.isVisible !== false;

          return (
            <Card
              key={sec.id}
              className={visible ? "bg-surface" : "bg-ivory opacity-75"}
            >
              <CardContent className="p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="indigo">
                        {SECTION_TYPE_LABELS[sec.type]}
                      </Badge>
                      <Badge variant="outline">
                        Tone: {sec.tone ?? "surface"}
                      </Badge>
                      <StatusBadge
                        status={visible ? "active" : "revoked"}
                        label={visible ? "Visible" : "Hidden"}
                      />
                    </div>
                    <p className="font-semibold text-sm text-charcoal">
                      {sec.title}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={idx === 0 || saving}
                      aria-label={`Move ${sec.title} up`}
                      onClick={() =>
                        void persistConfig(
                          {
                            ...cfg,
                            sections: reorderList(sections, idx, -1),
                          },
                          "Section order updated.",
                        )
                      }
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={idx === sections.length - 1 || saving}
                      aria-label={`Move ${sec.title} down`}
                      onClick={() =>
                        void persistConfig(
                          {
                            ...cfg,
                            sections: reorderList(sections, idx, 1),
                          },
                          "Section order updated.",
                        )
                      }
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setExpandedId(isExpanded ? null : sec.id)}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      )}
                      {isExpanded ? "Close Editor" : "Edit Section"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={saving}
                      onClick={() =>
                        void persistConfig(
                          {
                            ...cfg,
                            sections: sections.map((s) =>
                              s.id === sec.id
                                ? { ...s, isVisible: !visible }
                                : s,
                            ),
                          },
                          visible
                            ? `Hidden section "${sec.title}".`
                            : `Shown section "${sec.title}".`,
                        )
                      }
                    >
                      {visible ? (
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {visible ? "Hide" : "Show"}
                    </Button>
                    <Button
                      variant="locked"
                      size="sm"
                      disabled={saving}
                      aria-label={`Delete section ${sec.title}`}
                      onClick={() =>
                        void persistConfig(
                          {
                            ...cfg,
                            sections: sections.filter((s) => s.id !== sec.id),
                          },
                          `Removed section "${sec.title}".`,
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {isExpanded ? (
                  <div className="space-y-4 border-t border-border-subtle pt-4">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                      <FormField
                        label="Eyebrow Label"
                        htmlFor={`sec-eye-${sec.id}`}
                      >
                        <Input
                          id={`sec-eye-${sec.id}`}
                          value={sec.eyebrow ?? ""}
                          onChange={(e) =>
                            updateSectionLocal(sec.id, {
                              eyebrow: e.target.value,
                            })
                          }
                        />
                      </FormField>
                      <FormField
                        label="Section Title"
                        htmlFor={`sec-title-${sec.id}`}
                      >
                        <Input
                          id={`sec-title-${sec.id}`}
                          value={sec.title}
                          onChange={(e) =>
                            updateSectionLocal(sec.id, {
                              title: e.target.value,
                            })
                          }
                        />
                      </FormField>
                      <FormField
                        label="Background Tone"
                        htmlFor={`sec-tone-${sec.id}`}
                      >
                        <SelectField
                          id={`sec-tone-${sec.id}`}
                          value={sec.tone ?? "surface"}
                          onValueChange={(t) =>
                            updateSectionLocal(sec.id, {
                              tone: t as ConsultancySection["tone"],
                            })
                          }
                          options={[
                            { value: "surface", label: "White Surface" },
                            { value: "ivory", label: "Warm Ivory" },
                            { value: "champagne", label: "Champagne Soft" },
                            { value: "indigo", label: "Consultancy Indigo" },
                          ]}
                        />
                      </FormField>
                    </div>

                    <FormField
                      label="Subtitle / Description"
                      htmlFor={`sec-sub-${sec.id}`}
                    >
                      <Textarea
                        id={`sec-sub-${sec.id}`}
                        rows={2}
                        value={sec.subtitle ?? ""}
                        onChange={(e) =>
                          updateSectionLocal(sec.id, {
                            subtitle: e.target.value,
                          })
                        }
                      />
                    </FormField>

                    {sec.type === "hero" ? (
                      <div className="space-y-4 rounded-lg border border-border-subtle bg-champagne-soft/20 p-4">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                          <FormField
                            label="Primary Button Text"
                            htmlFor={`sec-p1l-${sec.id}`}
                          >
                            <Input
                              id={`sec-p1l-${sec.id}`}
                              value={sec.primaryCtaLabel ?? ""}
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  primaryCtaLabel: e.target.value,
                                })
                              }
                            />
                          </FormField>
                          <FormField
                            label="Primary Button Link"
                            htmlFor={`sec-p1h-${sec.id}`}
                          >
                            <Input
                              id={`sec-p1h-${sec.id}`}
                              placeholder="#consultancy-form or #plans"
                              value={sec.primaryCtaHref ?? ""}
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  primaryCtaHref: e.target.value,
                                })
                              }
                            />
                          </FormField>
                          <FormField
                            label="Secondary Button Text"
                            htmlFor={`sec-p2l-${sec.id}`}
                          >
                            <Input
                              id={`sec-p2l-${sec.id}`}
                              value={sec.secondaryCtaLabel ?? ""}
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  secondaryCtaLabel: e.target.value,
                                })
                              }
                            />
                          </FormField>
                          <FormField
                            label="Secondary Button Link"
                            htmlFor={`sec-p2h-${sec.id}`}
                          >
                            <Input
                              id={`sec-p2h-${sec.id}`}
                              placeholder="#plans or /consultancy/dashboard/suppliers"
                              value={sec.secondaryCtaHref ?? ""}
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  secondaryCtaHref: e.target.value,
                                })
                              }
                            />
                          </FormField>
                        </div>

                        <FormField
                          label="Hero Side Benefits Heading"
                          htmlFor={`sec-bhead-${sec.id}`}
                        >
                          <Input
                            id={`sec-bhead-${sec.id}`}
                            value={cfg.benefitsHeading ?? ""}
                            onChange={(e) =>
                              setCfg({
                                ...cfg,
                                benefitsHeading: e.target.value,
                              })
                            }
                          />
                        </FormField>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                              Hero Highlights List ({benefitsList.length})
                            </p>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setCfg({
                                  ...cfg,
                                  benefitsList: [...benefitsList, ""],
                                })
                              }
                            >
                              <Plus
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />{" "}
                              Add Bullet
                            </Button>
                          </div>
                          {benefitsList.map((line, bIdx) => (
                            <div key={bIdx} className="flex items-center gap-2">
                              <Input
                                aria-label={`Hero highlight ${bIdx + 1}`}
                                value={line}
                                onChange={(e) => {
                                  const next = [...benefitsList];
                                  next[bIdx] = e.target.value;
                                  setCfg({ ...cfg, benefitsList: next });
                                }}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="text-locked"
                                aria-label="Remove highlight"
                                onClick={() =>
                                  setCfg({
                                    ...cfg,
                                    benefitsList: benefitsList.filter(
                                      (_, i) => i !== bIdx,
                                    ),
                                  })
                                }
                              >
                                <Trash2
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {sec.type === "vendor_categories" ? (
                      <div className="space-y-3 rounded-lg border border-border-subtle bg-champagne-soft/20 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">
                            Category Grid Display Options
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onJumpToTab("categories")}
                          >
                            Manage Vendor Categories &rarr;
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <FormField
                            label="Grid Columns"
                            htmlFor={`sec-cols-${sec.id}`}
                          >
                            <SelectField
                              id={`sec-cols-${sec.id}`}
                              value={String(sec.categoryDisplay?.columns ?? 3)}
                              onValueChange={(v) =>
                                updateSectionLocal(sec.id, {
                                  categoryDisplay: {
                                    ...sec.categoryDisplay,
                                    columns: Number(v) as 2 | 3 | 4,
                                  },
                                })
                              }
                              options={[
                                { value: "2", label: "2 Columns" },
                                { value: "3", label: "3 Columns" },
                                { value: "4", label: "4 Columns" },
                              ]}
                            />
                          </FormField>
                          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer pt-5">
                            <Checkbox
                              checked={
                                sec.categoryDisplay?.showVendorCounts !== false
                              }
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  categoryDisplay: {
                                    ...sec.categoryDisplay,
                                    showVendorCounts: e.target.checked,
                                  },
                                })
                              }
                            />
                            Show vendor count badges
                          </label>
                          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer pt-5">
                            <Checkbox
                              checked={
                                sec.categoryDisplay?.showHighlights !== false
                              }
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  categoryDisplay: {
                                    ...sec.categoryDisplay,
                                    showHighlights: e.target.checked,
                                  },
                                })
                              }
                            />
                            Show card bullet points
                          </label>
                          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer pt-5">
                            <Checkbox
                              checked={
                                sec.categoryDisplay?.showSelectAction !== false
                              }
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  categoryDisplay: {
                                    ...sec.categoryDisplay,
                                    showSelectAction: e.target.checked,
                                  },
                                })
                              }
                            />
                            Show &ldquo;Add to Checklist&rdquo; button
                          </label>
                        </div>
                      </div>
                    ) : null}

                    {sec.type === "consultancy_form" ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-champagne-soft/20 p-4">
                        <p className="text-xs text-muted">
                          Manage all checkboxes, dropdowns, inputs, and form
                          options in the Form &amp; Checkboxes tab.
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onJumpToTab("form")}
                        >
                          Open Form &amp; Checkboxes Builder &rarr;
                        </Button>
                      </div>
                    ) : null}

                    {sec.type === "directory_ledger" ? (
                      <div className="space-y-4 rounded-lg border border-border-subtle bg-champagne-soft/20 p-4">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                          <FormField
                            label="Preview Rows Shown"
                            htmlFor={`sec-rows-${sec.id}`}
                          >
                            <Input
                              id={`sec-rows-${sec.id}`}
                              type="number"
                              min={1}
                              max={20}
                              value={cfg.previewRowLimit ?? 6}
                              onChange={(e) =>
                                setCfg({
                                  ...cfg,
                                  previewRowLimit: Number(e.target.value) || 6,
                                })
                              }
                            />
                          </FormField>
                          <FormField
                            label="All Cities Label"
                            htmlFor={`sec-allc-${sec.id}`}
                          >
                            <Input
                              id={`sec-allc-${sec.id}`}
                              value={cfg.cityFilterAllLabel ?? ""}
                              onChange={(e) =>
                                setCfg({
                                  ...cfg,
                                  cityFilterAllLabel: e.target.value,
                                })
                              }
                            />
                          </FormField>
                          <FormField
                            label="All Categories Label"
                            htmlFor={`sec-allcat-${sec.id}`}
                          >
                            <Input
                              id={`sec-allcat-${sec.id}`}
                              value={cfg.categoryFilterAllLabel ?? ""}
                              onChange={(e) =>
                                setCfg({
                                  ...cfg,
                                  categoryFilterAllLabel: e.target.value,
                                })
                              }
                            />
                          </FormField>
                          <FormField
                            label="Locked Contact Badge"
                            htmlFor={`sec-lck-${sec.id}`}
                          >
                            <Input
                              id={`sec-lck-${sec.id}`}
                              value={cfg.lockedContactLabel ?? ""}
                              onChange={(e) =>
                                setCfg({
                                  ...cfg,
                                  lockedContactLabel: e.target.value,
                                })
                              }
                            />
                          </FormField>
                        </div>

                        <div className="space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                            Show / Hide Table Filters &amp; Columns
                          </p>
                          <div className="flex flex-wrap gap-4">
                            {(
                              [
                                ["showCityFilter", "City Filter Dropdown"],
                                [
                                  "showCategoryFilter",
                                  "Category Filter Dropdown",
                                ],
                                ["showCity", "City Column"],
                                ["showCategory", "Category Column"],
                                ["showSpecialty", "Specialty Column"],
                                ["showContact", "Locked Contact Column"],
                                ["showVerifiedBadge", "Verified Badge Column"],
                              ] as const
                            ).map(([colKey, colLabel]) => (
                              <label
                                key={colKey}
                                className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer"
                              >
                                <Checkbox
                                  checked={
                                    colKey === "showVerifiedBadge"
                                      ? Boolean(sec.ledgerColumns?.[colKey])
                                      : sec.ledgerColumns?.[colKey] !== false
                                  }
                                  onChange={(e) =>
                                    updateSectionLocal(sec.id, {
                                      ledgerColumns: {
                                        ...sec.ledgerColumns,
                                        [colKey]: e.target.checked,
                                      },
                                    })
                                  }
                                />
                                {colLabel}
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {sec.type === "checklist" ? (
                      <div className="space-y-3 rounded-lg border border-border-subtle bg-champagne-soft/20 p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">
                            Checklist / Step Cards ({(sec.items ?? []).length})
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const nextItem: ConsultancyChecklistItem = {
                                id: makeConsultancyUid("chk"),
                                badge: `Step 0${(sec.items ?? []).length + 1}`,
                                title: "New Step / Highlight",
                                description: "",
                                isVisible: true,
                              };
                              updateSectionLocal(sec.id, {
                                items: [...(sec.items ?? []), nextItem],
                              });
                            }}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />{" "}
                            Add Card
                          </Button>
                        </div>

                        {(sec.items ?? []).map((item, itemIdx) => (
                          <div
                            key={item.id}
                            className="space-y-2 rounded-md border border-border-subtle bg-surface p-3"
                          >
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                              <Input
                                aria-label="Card badge"
                                placeholder="Badge (e.g. Step 01)"
                                value={item.badge ?? ""}
                                onChange={(e) =>
                                  updateSectionLocal(sec.id, {
                                    items: (sec.items ?? []).map((it) =>
                                      it.id === item.id
                                        ? { ...it, badge: e.target.value }
                                        : it,
                                    ),
                                  })
                                }
                              />
                              <Input
                                aria-label="Card title"
                                placeholder="Card Title"
                                className="sm:col-span-2"
                                value={item.title}
                                onChange={(e) =>
                                  updateSectionLocal(sec.id, {
                                    items: (sec.items ?? []).map((it) =>
                                      it.id === item.id
                                        ? { ...it, title: e.target.value }
                                        : it,
                                    ),
                                  })
                                }
                              />
                            </div>
                            <Textarea
                              aria-label="Card description"
                              rows={2}
                              placeholder="Card description..."
                              value={item.description ?? ""}
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  items: (sec.items ?? []).map((it) =>
                                    it.id === item.id
                                      ? { ...it, description: e.target.value }
                                      : it,
                                  ),
                                })
                              }
                            />
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-muted">
                                Card #{itemIdx + 1}
                              </span>
                              <div className="flex gap-1.5">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    updateSectionLocal(sec.id, {
                                      items: (sec.items ?? []).map((it) =>
                                        it.id === item.id
                                          ? {
                                              ...it,
                                              isVisible: it.isVisible === false,
                                            }
                                          : it,
                                      ),
                                    })
                                  }
                                >
                                  {item.isVisible !== false ? "Hide" : "Show"}
                                </Button>
                                <Button
                                  type="button"
                                  variant="locked"
                                  size="sm"
                                  aria-label="Delete checklist card"
                                  onClick={() =>
                                    updateSectionLocal(sec.id, {
                                      items: (sec.items ?? []).filter(
                                        (it) => it.id !== item.id,
                                      ),
                                    })
                                  }
                                >
                                  <Trash2
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {sec.type === "faq" ? (
                      <div className="space-y-3 rounded-lg border border-border-subtle bg-champagne-soft/20 p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">
                            FAQ Items ({(sec.faqs ?? []).length})
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const nextFaq: ConsultancyFaqItem = {
                                id: makeConsultancyUid("faq"),
                                question: "New question?",
                                answer: "Answer here.",
                                isVisible: true,
                              };
                              updateSectionLocal(sec.id, {
                                faqs: [...(sec.faqs ?? []), nextFaq],
                              });
                            }}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />{" "}
                            Add FAQ
                          </Button>
                        </div>

                        {(sec.faqs ?? []).map((fq) => (
                          <div
                            key={fq.id}
                            className="space-y-2 rounded-md border border-border-subtle bg-surface p-3"
                          >
                            <Input
                              aria-label="FAQ question"
                              placeholder="Question"
                              value={fq.question}
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  faqs: (sec.faqs ?? []).map((x) =>
                                    x.id === fq.id
                                      ? { ...x, question: e.target.value }
                                      : x,
                                  ),
                                })
                              }
                            />
                            <Textarea
                              aria-label="FAQ answer"
                              rows={2}
                              placeholder="Answer"
                              value={fq.answer}
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  faqs: (sec.faqs ?? []).map((x) =>
                                    x.id === fq.id
                                      ? { ...x, answer: e.target.value }
                                      : x,
                                  ),
                                })
                              }
                            />
                            <div className="flex justify-end gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  updateSectionLocal(sec.id, {
                                    faqs: (sec.faqs ?? []).map((x) =>
                                      x.id === fq.id
                                        ? {
                                            ...x,
                                            isVisible: x.isVisible === false,
                                          }
                                        : x,
                                    ),
                                  })
                                }
                              >
                                {fq.isVisible !== false ? "Hide" : "Show"}
                              </Button>
                              <Button
                                type="button"
                                variant="locked"
                                size="sm"
                                aria-label="Delete FAQ"
                                onClick={() =>
                                  updateSectionLocal(sec.id, {
                                    faqs: (sec.faqs ?? []).filter(
                                      (x) => x.id !== fq.id,
                                    ),
                                  })
                                }
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {sec.type === "rich_text" || sec.type === "cta_banner" ? (
                      <div className="space-y-3 rounded-lg border border-border-subtle bg-champagne-soft/20 p-4">
                        <FormField
                          label="Body Content"
                          htmlFor={`sec-body-${sec.id}`}
                        >
                          <Textarea
                            id={`sec-body-${sec.id}`}
                            rows={3}
                            value={sec.body ?? ""}
                            onChange={(e) =>
                              updateSectionLocal(sec.id, {
                                body: e.target.value,
                              })
                            }
                          />
                        </FormField>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <FormField
                            label="Primary CTA Label"
                            htmlFor={`sec-c1l-${sec.id}`}
                          >
                            <Input
                              id={`sec-c1l-${sec.id}`}
                              value={sec.primaryCtaLabel ?? ""}
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  primaryCtaLabel: e.target.value,
                                })
                              }
                            />
                          </FormField>
                          <FormField
                            label="Primary CTA Link"
                            htmlFor={`sec-c1h-${sec.id}`}
                          >
                            <Input
                              id={`sec-c1h-${sec.id}`}
                              value={sec.primaryCtaHref ?? ""}
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  primaryCtaHref: e.target.value,
                                })
                              }
                            />
                          </FormField>
                          <FormField
                            label="Secondary CTA Label"
                            htmlFor={`sec-c2l-${sec.id}`}
                          >
                            <Input
                              id={`sec-c2l-${sec.id}`}
                              value={sec.secondaryCtaLabel ?? ""}
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  secondaryCtaLabel: e.target.value,
                                })
                              }
                            />
                          </FormField>
                          <FormField
                            label="Secondary CTA Link"
                            htmlFor={`sec-c2h-${sec.id}`}
                          >
                            <Input
                              id={`sec-c2h-${sec.id}`}
                              value={sec.secondaryCtaHref ?? ""}
                              onChange={(e) =>
                                updateSectionLocal(sec.id, {
                                  secondaryCtaHref: e.target.value,
                                })
                              }
                            />
                          </FormField>
                        </div>
                      </div>
                    ) : null}

                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="consultancy"
                        size="sm"
                        isLoading={saving}
                        onClick={() =>
                          void persistConfig(
                            cfg,
                            `Saved section "${sec.title}".`,
                          )
                        }
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" /> Save
                        Section Changes
                      </Button>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            Header, Packages Page &amp; Subscriber Portal Labels
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <FormField label="Portal Brand Title" htmlFor="g-brand">
              <Input
                id="g-brand"
                value={cfg.brandTitle ?? ""}
                onChange={(e) => setCfg({ ...cfg, brandTitle: e.target.value })}
              />
            </FormField>
            <FormField label="Portal Brand Subtitle" htmlFor="g-bsub">
              <Input
                id="g-bsub"
                value={cfg.brandSubtitle ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, brandSubtitle: e.target.value })
                }
              />
            </FormField>
            <FormField label="Back to Main Site Label" htmlFor="g-back">
              <Input
                id="g-back"
                value={cfg.backToStoreLabel ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, backToStoreLabel: e.target.value })
                }
              />
            </FormField>
            <FormField label="Header Login Button" htmlFor="g-login">
              <Input
                id="g-login"
                value={cfg.headerLoginLabel ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, headerLoginLabel: e.target.value })
                }
              />
            </FormField>
            <FormField label="Header Plans Button" htmlFor="g-plans">
              <Input
                id="g-plans"
                value={cfg.headerPlansLabel ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, headerPlansLabel: e.target.value })
                }
              />
            </FormField>
            <FormField label="Footer Title" htmlFor="g-foot">
              <Input
                id="g-foot"
                value={cfg.footerTitle ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, footerTitle: e.target.value })
                }
              />
            </FormField>
            <FormField label="Packages Page Heading" htmlFor="g-pkg-head">
              <Input
                id="g-pkg-head"
                value={cfg.packagesPageHeading ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, packagesPageHeading: e.target.value })
                }
              />
            </FormField>
            <FormField label="Locked Portal Title" htmlFor="g-lportal">
              <Input
                id="g-lportal"
                value={cfg.portalLockedTitle ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, portalLockedTitle: e.target.value })
                }
              />
            </FormField>
            <FormField label="Portal Welcome Heading" htmlFor="g-pwelcome">
              <Input
                id="g-pwelcome"
                value={cfg.portalWelcomeHeading ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, portalWelcomeHeading: e.target.value })
                }
              />
            </FormField>
          </div>

          <FormField label="Locked Portal Message" htmlFor="g-ldesc">
            <Textarea
              id="g-ldesc"
              rows={2}
              value={cfg.portalLockedDescription ?? ""}
              onChange={(e) =>
                setCfg({ ...cfg, portalLockedDescription: e.target.value })
              }
            />
          </FormField>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <Checkbox
                checked={cfg.enableCsvExport !== false}
                onChange={(e) =>
                  setCfg({ ...cfg, enableCsvExport: e.target.checked })
                }
              />
              Allow paid members to download the city vendor list as CSV
            </label>

            <Button
              variant="consultancy"
              isLoading={saving}
              onClick={() =>
                void persistConfig(cfg, "Global consultancy settings saved.")
              }
            >
              <Save className="h-4 w-4" aria-hidden="true" /> Save Global
              Settings
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

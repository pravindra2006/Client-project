import * as React from "react";
import {
  CheckCircle2,
  Edit3,
  Lock,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import {
  slugify,
  type ModuleDto,
  type PackageDto,
  type ServiceCategoryDto,
} from "@devashish/shared";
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
} from "@/components/ui";
import { formatInr } from "@/lib/utils";
import { VALIDITY_PRESET_OPTIONS } from "./consultancy-presets";

const AGARBATTI_PRESET_TERMS = [
  "perfum",
  "bamboo",
  "premix",
  "coating",
  "packag",
  "machin",
];

export function ConsultancyPlansTab({
  packages,
  categories,
  modules,
  onSaveEntity,
  onRemoveEntity,
}: {
  packages: PackageDto[];
  categories: ServiceCategoryDto[];
  modules: ModuleDto[];
  onSaveEntity: (
    body: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
  onRemoveEntity: (entity: string, id: string, label: string) => Promise<void>;
}) {
  const [editingOpen, setEditingOpen] = React.useState(false);
  const [pkgId, setPkgId] = React.useState<string | undefined>(undefined);
  const [pkgName, setPkgName] = React.useState("");
  const [pkgSlug, setPkgSlug] = React.useState("");
  const [pkgBundleLabel, setPkgBundleLabel] = React.useState("");
  const [pkgTagline, setPkgTagline] = React.useState("");
  const [pkgPrice, setPkgPrice] = React.useState("4999");
  const [validityPreset, setValidityPreset] = React.useState("365");
  const [customDays, setCustomDays] = React.useState("365");
  const [pkgCredits, setPkgCredits] = React.useState("3");
  const [pkgQuota, setPkgQuota] = React.useState("8");
  const [featuresList, setFeaturesList] = React.useState<string[]>([""]);
  const [unlockAllCategories, setUnlockAllCategories] = React.useState(false);
  const [selectedCategoryIds, setSelectedCategoryIds] = React.useState<
    string[]
  >([]);
  const [includeMarketingSocial, setIncludeMarketingSocial] =
    React.useState(true);
  const [allowCsvExport, setAllowCsvExport] = React.useState(true);
  const [selectedModuleIds, setSelectedModuleIds] = React.useState<string[]>(
    [],
  );
  const [pkgFeatured, setPkgFeatured] = React.useState(false);

  const activeCategories = React.useMemo(
    () => categories.filter((c) => c.isActive !== false),
    [categories],
  );

  function resetForm() {
    setEditingOpen(false);
    setPkgId(undefined);
    setPkgName("");
    setPkgSlug("");
    setPkgBundleLabel("");
    setPkgTagline("");
    setPkgPrice("4999");
    setValidityPreset("365");
    setCustomDays("365");
    setPkgCredits("3");
    setPkgQuota("8");
    setFeaturesList([""]);
    setUnlockAllCategories(true);
    setSelectedCategoryIds(activeCategories.map((c) => c.id));
    setIncludeMarketingSocial(true);
    setAllowCsvExport(true);
    setSelectedModuleIds(modules.map((m) => m.id));
    setPkgFeatured(false);
  }

  function startNewPlan() {
    setPkgId(undefined);
    setPkgName("");
    setPkgSlug("");
    setPkgBundleLabel("Custom Business Bundle");
    setPkgTagline("");
    setPkgPrice("4999");
    setValidityPreset("365");
    setCustomDays("365");
    setPkgCredits("3");
    setPkgQuota("8");
    setFeaturesList([""]);
    setUnlockAllCategories(false);
    applyAgarbattiPreset();
    setIncludeMarketingSocial(true);
    setAllowCsvExport(true);
    setSelectedModuleIds(modules.map((m) => m.id));
    setPkgFeatured(false);
    setEditingOpen(true);
  }

  function startEditPlan(p: PackageDto) {
    setPkgId(p.id);
    setPkgName(p.name);
    setPkgSlug(p.slug);
    setPkgBundleLabel(p.bundleLabel ?? "");
    setPkgTagline(p.tagline ?? "");
    setPkgPrice(String(p.priceInr));
    if (!p.validityDays) {
      setValidityPreset("lifetime");
    } else if (["30", "90", "180", "365"].includes(String(p.validityDays))) {
      setValidityPreset(String(p.validityDays));
    } else {
      setValidityPreset("custom");
      setCustomDays(String(p.validityDays));
    }
    setPkgCredits(String(p.consultationCredits));
    setPkgQuota(String(p.liveClassQuota));
    setFeaturesList((p.featuresJson ?? []).length > 0 ? p.featuresJson : [""]);
    setUnlockAllCategories(Boolean(p.unlockAllCategories));
    setSelectedCategoryIds(
      p.includedCategoryIds && p.includedCategoryIds.length > 0
        ? p.includedCategoryIds
        : activeCategories.map((c) => c.id),
    );
    setIncludeMarketingSocial(p.includeMarketingSocial !== false);
    setAllowCsvExport(p.allowCsvExport !== false);
    setSelectedModuleIds(
      p.moduleIds && p.moduleIds.length > 0
        ? p.moduleIds
        : modules.map((m) => m.id),
    );
    setPkgFeatured(p.isFeatured);
    setEditingOpen(true);
  }

  function resolveValidityDays(): number | null {
    if (validityPreset === "lifetime") return null;
    if (validityPreset === "custom") {
      const n = Number(customDays);
      return Number.isFinite(n) && n > 0 ? n : 365;
    }
    return Number(validityPreset) || 365;
  }

  function applyAgarbattiPreset() {
    const ids = activeCategories
      .filter((c) => {
        const text = `${c.slug} ${c.name} ${c.shortTag ?? ""}`.toLowerCase();
        return AGARBATTI_PRESET_TERMS.some((term) => text.includes(term));
      })
      .map((c) => c.id);
    setUnlockAllCategories(false);
    setSelectedCategoryIds(ids);
  }

  function toggleCategory(id: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function toggleModule(id: string) {
    setSelectedModuleIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface p-4">
        <div>
          <p className="text-sm font-semibold text-charcoal">
            3 Package Tiers &amp; Access Rules
          </p>
          <p className="text-xs text-muted">
            Decide exact vendor categories, learning modules, social links, CSV
            export, and 1-on-1 calls unlocked at each price level.
          </p>
        </div>
        <Button
          type="button"
          variant="consultancy"
          size="sm"
          onClick={startNewPlan}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add New Plan
        </Button>
      </div>

      {/* VISUAL 3-PACKAGE OVERVIEW CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {packages.map((p) => {
          const catCount = p.includedCategoryNames?.length ?? 0;
          return (
            <Card
              key={p.id}
              className={`bg-surface flex flex-col justify-between ${
                p.isFeatured ? "border-indigo ring-1 ring-indigo/25" : ""
              }`}
            >
              <CardHeader className="space-y-2 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge
                    status={p.isActive ? "active" : "archived"}
                    label={p.isActive ? "Active" : "Hidden"}
                  />
                  {p.isFeatured ? (
                    <Badge variant="indigo">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Popular
                    </Badge>
                  ) : null}
                </div>
                {p.bundleLabel ? (
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-champagne">
                    {p.bundleLabel}
                  </p>
                ) : null}
                <CardTitle className="text-lg">{p.name}</CardTitle>
                <p className="font-mono text-2xl font-bold text-charcoal">
                  {formatInr(p.priceInr)}
                  <span className="text-xs font-normal text-muted">
                    {" "}
                    / {p.validityDays ? `${p.validityDays}d` : "Lifetime"}
                  </span>
                </p>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="rounded-md border border-border-subtle bg-ivory p-3 space-y-1.5 text-xs">
                  <p className="font-semibold text-charcoal flex items-center gap-1.5">
                    <Unlock
                      className="h-3.5 w-3.5 text-indigo"
                      aria-hidden="true"
                    />
                    {p.unlockAllCategories
                      ? "All Vendor Categories Unlocked"
                      : `${catCount} Vendor Categories Unlocked`}
                  </p>
                  <p className="text-muted">
                    {(p.moduleIds ?? []).length} Modules &bull;{" "}
                    {p.consultationCredits} Calls &bull; {p.liveClassQuota} Live
                    Q&amp;A
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1 text-[11px]">
                    <span
                      className={
                        p.includeMarketingSocial !== false
                          ? "text-success font-medium"
                          : "text-muted"
                      }
                    >
                      {p.includeMarketingSocial !== false ? "✓" : "✕"} Social
                      &amp; Web Links
                    </span>
                    <span
                      className={
                        p.allowCsvExport !== false
                          ? "text-success font-medium"
                          : "text-muted"
                      }
                    >
                      {p.allowCsvExport !== false ? "✓" : "✕"} CSV Download
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="consultancy"
                    size="sm"
                    className="flex-1"
                    onClick={() => startEditPlan(p)}
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Price &amp; Access
                  </Button>
                  <Button
                    type="button"
                    variant="locked"
                    size="sm"
                    aria-label={`Delete plan ${p.name}`}
                    onClick={() => void onRemoveEntity("package", p.id, "Plan")}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* PLAN ACCESS & PRICING EDITOR */}
      {editingOpen ? (
        <Card className="border-indigo/30 bg-surface">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>
              {pkgId ? `Edit Bundle: ${pkgName}` : "Create New Business Bundle"}
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={resetForm}>
              <X className="h-4 w-4" aria-hidden="true" /> Close
            </Button>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <FormField label="Bundle Name" htmlFor="pk-name">
                <Input
                  id="pk-name"
                  placeholder="e.g. Agarbatti Business Complete Bundle"
                  value={pkgName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPkgName(val);
                    if (!pkgId) setPkgSlug(slugify(val));
                  }}
                />
              </FormField>

              <FormField label="Short Bundle Label" htmlFor="pk-label">
                <Input
                  id="pk-label"
                  placeholder="e.g. Zero-to-End Agarbatti Launch"
                  value={pkgBundleLabel}
                  onChange={(e) => setPkgBundleLabel(e.target.value)}
                />
              </FormField>

              <FormField label="URL Slug" htmlFor="pk-slug">
                <Input
                  id="pk-slug"
                  placeholder="e.g. starter-city-pass"
                  value={pkgSlug}
                  onChange={(e) => setPkgSlug(slugify(e.target.value))}
                />
              </FormField>

              <FormField label="Price (INR)" htmlFor="pk-price">
                <Input
                  id="pk-price"
                  type="number"
                  min={1}
                  value={pkgPrice}
                  onChange={(e) => setPkgPrice(e.target.value)}
                />
              </FormField>

              <FormField label="Access Duration" htmlFor="pk-val">
                <div className="space-y-2">
                  <SelectField
                    id="pk-val"
                    value={validityPreset}
                    onValueChange={setValidityPreset}
                    options={VALIDITY_PRESET_OPTIONS}
                  />
                  {validityPreset === "custom" ? (
                    <Input
                      aria-label="Custom validity days"
                      type="number"
                      min={1}
                      value={customDays}
                      onChange={(e) => setCustomDays(e.target.value)}
                    />
                  ) : null}
                </div>
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="1-on-1 Calls" htmlFor="pk-cred">
                  <Input
                    id="pk-cred"
                    type="number"
                    min={0}
                    value={pkgCredits}
                    onChange={(e) => setPkgCredits(e.target.value)}
                  />
                </FormField>
                <FormField label="Live Sessions" htmlFor="pk-quota">
                  <Input
                    id="pk-quota"
                    type="number"
                    min={0}
                    value={pkgQuota}
                    onChange={(e) => setPkgQuota(e.target.value)}
                  />
                </FormField>
              </div>
            </div>

            <FormField
              label="Short Tagline (1-line explanation)"
              htmlFor="pk-tag"
            >
              <Input
                id="pk-tag"
                placeholder="Zero-to-end Agarbatti vendors: Perfume, Bamboo Sticks, Premix, Coating, Packaging & Machinery"
                value={pkgTagline}
                onChange={(e) => setPkgTagline(e.target.value)}
              />
            </FormField>

            {/* VENDOR ACCESS PERMISSION MATRIX */}
            <div className="rounded-lg border border-indigo/20 bg-ivory p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo">
                    Vendor Categories Unlocked in This Price
                  </p>
                  <p className="text-xs text-muted">
                    Choose either 100% All Categories or tick the exact services
                    (e.g. Zero-to-End Agarbatti Bundle).
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={applyAgarbattiPreset}
                >
                  Apply Zero-to-End Agarbatti Preset
                </Button>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-charcoal cursor-pointer">
                <Checkbox
                  checked={unlockAllCategories}
                  onChange={(e) => setUnlockAllCategories(e.target.checked)}
                />
                Unlock 100% of All Current &amp; Future Service Categories
              </label>

              {!unlockAllCategories ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 pt-1">
                  {activeCategories.map((cat) => (
                    <label
                      key={cat.id}
                      className="flex items-center gap-2 rounded border border-border-subtle bg-surface px-3 py-2 text-xs text-charcoal cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedCategoryIds.includes(cat.id)}
                        onChange={() => toggleCategory(cat.id)}
                      />
                      <span>{cat.shortTag || cat.name}</span>
                    </label>
                  ))}
                </div>
              ) : null}

              <div className="border-t border-border-subtle pt-3 flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                  <Checkbox
                    checked={includeMarketingSocial}
                    onChange={(e) =>
                      setIncludeMarketingSocial(e.target.checked)
                    }
                  />
                  {includeMarketingSocial ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-muted" />
                  )}
                  Unlock Instagram, YouTube &amp; Website Handles
                </label>

                <label className="inline-flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                  <Checkbox
                    checked={allowCsvExport}
                    onChange={(e) => setAllowCsvExport(e.target.checked)}
                  />
                  Allow 1-Click CSV Vendor List Download
                </label>
              </div>
            </div>

            {modules.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Learning Modules Unlocked
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {modules.map((m) => (
                    <label
                      key={m.id}
                      className="inline-flex items-center gap-2 text-xs text-charcoal cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedModuleIds.includes(m.id)}
                        onChange={() => toggleModule(m.id)}
                      />
                      <span>
                        #{m.moduleNumber} {m.title}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-2 rounded-lg border border-border-subtle bg-champagne-soft/20 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Bullet Highlights Shown on Bundle Card
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFeaturesList([...featuresList, ""])}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Line
                </Button>
              </div>
              <div className="space-y-2">
                {featuresList.map((feat, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Input
                      aria-label={`Plan feature ${idx + 1}`}
                      value={feat}
                      onChange={(e) => {
                        const next = [...featuresList];
                        next[idx] = e.target.value;
                        setFeaturesList(next);
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setFeaturesList(
                          featuresList.filter((_, i) => i !== idx),
                        )
                      }
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <Checkbox
                checked={pkgFeatured}
                onChange={(e) => setPkgFeatured(e.target.checked)}
              />
              Mark as &ldquo;Most Popular&rdquo; Plan
            </label>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="consultancy"
                disabled={!pkgName.trim() || !pkgSlug.trim()}
                onClick={async () => {
                  const ok = await onSaveEntity(
                    {
                      entity: "package",
                      ...(pkgId ? { id: pkgId } : {}),
                      name: pkgName.trim(),
                      slug: pkgSlug.trim(),
                      bundleLabel: pkgBundleLabel.trim() || null,
                      tagline: pkgTagline.trim() || null,
                      priceInr: Number(pkgPrice),
                      validityDays: resolveValidityDays(),
                      featuresJson: featuresList
                        .map((s) => s.trim())
                        .filter(Boolean),
                      consultationCredits: Number(pkgCredits) || 0,
                      liveClassQuota: Number(pkgQuota) || 0,
                      unlockAllCategories,
                      includedCategoryIds: unlockAllCategories
                        ? []
                        : selectedCategoryIds,
                      includeMarketingSocial,
                      allowCsvExport,
                      isFeatured: pkgFeatured,
                      isActive: true,
                      moduleIds: selectedModuleIds,
                    },
                    pkgId ? "Bundle access & pricing saved." : "Plan created.",
                  );
                  if (ok) resetForm();
                }}
              >
                <Save className="h-4 w-4" aria-hidden="true" />{" "}
                {pkgId ? "Save Bundle Changes" : "Save Plan"}
              </Button>
              <Button variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

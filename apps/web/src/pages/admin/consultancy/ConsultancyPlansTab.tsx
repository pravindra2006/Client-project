import * as React from "react";
import { Plus, Save, Trash2, X } from "lucide-react";
import { slugify, type ModuleDto, type PackageDto } from "@devashish/shared";
import {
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { formatInr } from "@/lib/utils";
import { VALIDITY_PRESET_OPTIONS } from "./consultancy-presets";

export function ConsultancyPlansTab({
  packages,
  modules,
  onSaveEntity,
  onRemoveEntity,
}: {
  packages: PackageDto[];
  modules: ModuleDto[];
  onSaveEntity: (
    body: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
  onRemoveEntity: (entity: string, id: string, label: string) => Promise<void>;
}) {
  const [pkgId, setPkgId] = React.useState<string | undefined>(undefined);
  const [pkgName, setPkgName] = React.useState("");
  const [pkgSlug, setPkgSlug] = React.useState("");
  const [pkgTagline, setPkgTagline] = React.useState("");
  const [pkgPrice, setPkgPrice] = React.useState("4999");
  const [validityPreset, setValidityPreset] = React.useState("365");
  const [customDays, setCustomDays] = React.useState("365");
  const [pkgCredits, setPkgCredits] = React.useState("3");
  const [pkgQuota, setPkgQuota] = React.useState("8");
  const [featuresList, setFeaturesList] = React.useState<string[]>([""]);
  const [selectedModuleIds, setSelectedModuleIds] = React.useState<string[]>(
    [],
  );
  const [pkgFeatured, setPkgFeatured] = React.useState(false);

  React.useEffect(() => {
    if (!pkgId && selectedModuleIds.length === 0 && modules.length > 0) {
      setSelectedModuleIds(modules.map((m) => m.id));
    }
  }, [modules, pkgId, selectedModuleIds.length]);

  function resetForm() {
    setPkgId(undefined);
    setPkgName("");
    setPkgSlug("");
    setPkgTagline("");
    setPkgPrice("4999");
    setValidityPreset("365");
    setCustomDays("365");
    setPkgCredits("3");
    setPkgQuota("8");
    setFeaturesList([""]);
    setSelectedModuleIds(modules.map((m) => m.id));
    setPkgFeatured(false);
  }

  function resolveValidityDays(): number | null {
    if (validityPreset === "lifetime") return null;
    if (validityPreset === "custom") {
      const n = Number(customDays);
      return Number.isFinite(n) && n > 0 ? n : 365;
    }
    return Number(validityPreset) || 365;
  }

  function toggleModule(id: string) {
    setSelectedModuleIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            {pkgId ? `Edit Plan: ${pkgName}` : "Create Membership Plan"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <FormField label="Plan Name" htmlFor="pk-name">
              <Input
                id="pk-name"
                placeholder="e.g. All-India Vendor Directory Pro"
                value={pkgName}
                onChange={(e) => {
                  const val = e.target.value;
                  setPkgName(val);
                  if (!pkgId) setPkgSlug(slugify(val));
                }}
              />
            </FormField>

            <FormField
              label="Plan Web Link"
              htmlFor="pk-slug"
              hint="Auto-generated from plan name"
            >
              <Input
                id="pk-slug"
                placeholder="e.g. all-india-directory-pro"
                value={pkgSlug}
                onChange={(e) => setPkgSlug(slugify(e.target.value))}
              />
            </FormField>

            <FormField label="Short Tagline" htmlFor="pk-tag">
              <Input
                id="pk-tag"
                placeholder="e.g. Best for fast-growing fragrance brands"
                value={pkgTagline}
                onChange={(e) => setPkgTagline(e.target.value)}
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
                    placeholder="Number of days"
                    value={customDays}
                    onChange={(e) => setCustomDays(e.target.value)}
                  />
                ) : null}
              </div>
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="1-on-1 Calls Included" htmlFor="pk-cred">
                <Input
                  id="pk-cred"
                  type="number"
                  min={0}
                  value={pkgCredits}
                  onChange={(e) => setPkgCredits(e.target.value)}
                />
              </FormField>
              <FormField label="Live Q&A Sessions" htmlFor="pk-quota">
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

          <div className="space-y-2 rounded-lg border border-border-subtle bg-champagne-soft/25 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Included Benefits Shown on Pricing Card
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFeaturesList([...featuresList, ""])}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Feature
              </Button>
            </div>
            <div className="space-y-2">
              {featuresList.map((feat, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    aria-label={`Plan feature ${idx + 1}`}
                    placeholder="e.g. Direct phone & WhatsApp contacts across 10+ cities"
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
                    aria-label="Remove feature"
                    className="text-muted hover:text-locked shrink-0"
                    onClick={() =>
                      setFeaturesList(featuresList.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {modules.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Course Modules Included in This Plan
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

          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <Checkbox
              checked={pkgFeatured}
              onChange={(e) => setPkgFeatured(e.target.checked)}
            />
            Highlight as &ldquo;Recommended / Most Popular&rdquo; Plan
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
                    tagline: pkgTagline.trim() || null,
                    priceInr: Number(pkgPrice),
                    validityDays: resolveValidityDays(),
                    featuresJson: featuresList
                      .map((s) => s.trim())
                      .filter(Boolean),
                    consultationCredits: Number(pkgCredits) || 0,
                    liveClassQuota: Number(pkgQuota) || 0,
                    isFeatured: pkgFeatured,
                    isActive: true,
                    moduleIds: selectedModuleIds,
                  },
                  pkgId ? "Plan updated." : "Membership plan created.",
                );
                if (ok) resetForm();
              }}
            >
              <Save className="h-4 w-4" aria-hidden="true" />{" "}
              {pkgId ? "Update Plan" : "Save Plan"}
            </Button>
            {pkgId ? (
              <Button variant="outline" onClick={resetForm}>
                <X className="h-4 w-4" aria-hidden="true" /> Cancel
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Plan</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Duration</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {packages.map((p) => (
            <TableRow key={p.id}>
              <TableCell>
                <p className="font-semibold">{p.name}</p>
                {p.tagline ? (
                  <p className="text-xs text-muted">{p.tagline}</p>
                ) : null}
              </TableCell>
              <TableCell className="font-mono">
                {formatInr(p.priceInr)}
              </TableCell>
              <TableCell>
                {p.validityDays ? `${p.validityDays} days` : "Lifetime"}
              </TableCell>
              <TableCell>
                <StatusBadge
                  status={p.isActive ? "active" : "archived"}
                  label={p.isActive ? "Active" : "Hidden"}
                />
              </TableCell>
              <TableCell className="flex gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setPkgId(p.id);
                    setPkgName(p.name);
                    setPkgSlug(p.slug);
                    setPkgTagline(p.tagline ?? "");
                    setPkgPrice(String(p.priceInr));
                    if (!p.validityDays) {
                      setValidityPreset("lifetime");
                    } else if (
                      ["30", "90", "180", "365"].includes(
                        String(p.validityDays),
                      )
                    ) {
                      setValidityPreset(String(p.validityDays));
                    } else {
                      setValidityPreset("custom");
                      setCustomDays(String(p.validityDays));
                    }
                    setPkgCredits(String(p.consultationCredits));
                    setPkgQuota(String(p.liveClassQuota));
                    setFeaturesList(
                      (p.featuresJson ?? []).length > 0 ? p.featuresJson : [""],
                    );
                    setSelectedModuleIds(
                      p.moduleIds && p.moduleIds.length > 0
                        ? p.moduleIds
                        : modules.map((m) => m.id),
                    );
                    setPkgFeatured(p.isFeatured);
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="locked"
                  size="sm"
                  aria-label={`Delete plan ${p.name}`}
                  onClick={() => void onRemoveEntity("package", p.id, "Plan")}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

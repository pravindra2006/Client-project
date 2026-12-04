import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import type {
  ConsultancyConfigSettings,
  ConsultancyIconKey,
  ConsultancyVendorCategory,
  VendorDirectoryItemDto,
} from "@devashish/shared";
import {
  CONSULTANCY_ICON_OPTIONS,
  ConsultancyCategoryIcon,
  makeConsultancyUid,
  reorderList,
} from "@/components/consultancy";
import {
  Alert,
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

export function ConsultancyCategoriesTab({
  config,
  suppliers,
  focusTrigger = 0,
  onSaveConfig,
}: {
  config: ConsultancyConfigSettings;
  suppliers: VendorDirectoryItemDto[];
  focusTrigger?: number;
  onSaveConfig: (
    nextConfig: ConsultancyConfigSettings,
    message: string,
  ) => Promise<boolean>;
}) {
  const categories = React.useMemo(
    () =>
      [...(config.vendorCategories ?? [])].sort(
        (a, b) => a.sortOrder - b.sortOrder,
      ),
    [config.vendorCategories],
  );

  const nameInputRef = React.useRef<HTMLInputElement | null>(null);

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [shortTag, setShortTag] = React.useState("");
  const [name, setName] = React.useState("");
  const [priceLabel, setPriceLabel] = React.useState("");
  const [turnaround, setTurnaround] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [icon, setIcon] = React.useState<ConsultancyIconKey>("briefcase");
  const [badge, setBadge] = React.useState("");
  const [highlights, setHighlights] = React.useState<string[]>([""]);
  const [addToFormChecklist, setAddToFormChecklist] = React.useState(true);
  const [isVisible, setIsVisible] = React.useState(true);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (focusTrigger > 0) {
      resetForm();
      setTimeout(() => nameInputRef.current?.focus(), 50);
    }
  }, [focusTrigger]);

  function resetForm() {
    setEditingId(null);
    setShortTag("");
    setName("");
    setPriceLabel("");
    setTurnaround("");
    setDescription("");
    setIcon("briefcase");
    setBadge("");
    setHighlights([""]);
    setAddToFormChecklist(true);
    setIsVisible(true);
    setFormError(null);
  }

  function startEdit(cat: ConsultancyVendorCategory) {
    setFormError(null);
    setEditingId(cat.id);
    setShortTag(cat.shortTag ?? "");
    setName(cat.name);
    setPriceLabel(cat.priceLabel ?? "");
    setTurnaround(cat.turnaround ?? "");
    setDescription(cat.description);
    setIcon(cat.icon ?? "briefcase");
    setBadge(cat.badge ?? "");
    setHighlights(
      cat.highlights && cat.highlights.length > 0 ? [...cat.highlights] : [""],
    );
    setAddToFormChecklist(cat.addToFormChecklist !== false);
    setIsVisible(cat.isVisible !== false);
    nameInputRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }

  async function saveCategoryList(
    nextCategories: ConsultancyVendorCategory[],
    message: string,
  ): Promise<boolean> {
    setSaving(true);
    try {
      return await onSaveConfig(
        { ...config, vendorCategories: nextCategories },
        message,
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit() {
    setFormError(null);
    const cleanTitle = shortTag.trim() || name.trim();
    const cleanFullName = name.trim() || shortTag.trim();
    if (cleanTitle.length < 2) {
      setFormError("Please enter a Service / Vendor Name.");
      return;
    }

    const cleanHighlights = highlights.map((h) => h.trim()).filter(Boolean);
    const nextItem: ConsultancyVendorCategory = {
      id: editingId ?? makeConsultancyUid("cat"),
      name: cleanFullName,
      shortTag: shortTag.trim() || undefined,
      priceLabel: priceLabel.trim() || undefined,
      turnaround: turnaround.trim() || undefined,
      description: description.trim(),
      icon,
      badge: badge.trim() || undefined,
      highlights: cleanHighlights,
      addToFormChecklist,
      isVisible,
      sortOrder: editingId
        ? (categories.find((c) => c.id === editingId)?.sortOrder ??
          categories.length + 1)
        : categories.length + 1,
    };

    const nextList = editingId
      ? categories.map((c) => (c.id === editingId ? nextItem : c))
      : [...categories, nextItem];

    const ok = await saveCategoryList(
      nextList,
      editingId
        ? `Updated "${nextItem.shortTag || nextItem.name}".`
        : `Added new service "${nextItem.shortTag || nextItem.name}".`,
    );
    if (ok) resetForm();
  }

  function countVendorsForCategory(catName: string): number {
    const target = catName.trim().toLowerCase();
    return suppliers.filter(
      (s) => s.isActive !== false && s.category.trim().toLowerCase() === target,
    ).length;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            {editingId
              ? `Edit Service: ${shortTag || name}`
              : "Add New Service or Vendor Type"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {formError ? <Alert variant="error">{formError}</Alert> : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <FormField
              label="Service / Vendor Name"
              htmlFor="cat-short"
              required
              hint="Example: Website Developer, Coating, Packaging Wala"
            >
              <Input
                ref={nameInputRef}
                id="cat-short"
                placeholder="e.g. Website Developer"
                value={shortTag}
                onChange={(e) => setShortTag(e.target.value)}
              />
            </FormField>

            <FormField
              label="Full Sub-Title / Group (Optional)"
              htmlFor="cat-name"
              hint="Leave blank to use same name"
            >
              <Input
                id="cat-name"
                placeholder="e.g. Website Developer & E-Commerce"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>

            <FormField label="Icon" htmlFor="cat-icon">
              <SelectField
                id="cat-icon"
                value={icon}
                onValueChange={(v) => setIcon(v as ConsultancyIconKey)}
                options={CONSULTANCY_ICON_OPTIONS.map((o) => ({
                  value: o.value,
                  label: o.label,
                }))}
              />
            </FormField>

            <FormField
              label="Starting Price / Fee (Optional)"
              htmlFor="cat-price"
            >
              <Input
                id="cat-price"
                placeholder="e.g. Starts ₹9,999 or Custom Quote"
                value={priceLabel}
                onChange={(e) => setPriceLabel(e.target.value)}
              />
            </FormField>

            <FormField
              label="Delivery / Timeline (Optional)"
              htmlFor="cat-turn"
            >
              <Input
                id="cat-turn"
                placeholder="e.g. 7-10 Days or Monthly"
                value={turnaround}
                onChange={(e) => setTurnaround(e.target.value)}
              />
            </FormField>

            <FormField label="Tag Badge (Optional)" htmlFor="cat-badge">
              <Input
                id="cat-badge"
                placeholder="e.g. New or Popular"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
              />
            </FormField>
          </div>

          <FormField label="Short Description" htmlFor="cat-desc">
            <Textarea
              id="cat-desc"
              rows={2}
              placeholder="Write 1-2 simple lines about what you offer in this service..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>

          <div className="space-y-2 rounded-lg border border-border-subtle bg-champagne-soft/25 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-charcoal">
                Key Points / What&rsquo;s Included (Optional)
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setHighlights([...highlights, ""])}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Point
              </Button>
            </div>
            <div className="space-y-2">
              {highlights.map((line, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    aria-label={`Service point ${idx + 1}`}
                    placeholder="e.g. Custom mobile website + WhatsApp checkout"
                    value={line}
                    onChange={(e) => {
                      const next = [...highlights];
                      next[idx] = e.target.value;
                      setHighlights(next);
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove point"
                    className="text-muted hover:text-locked shrink-0"
                    onClick={() =>
                      setHighlights(highlights.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <Checkbox
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                />
                Show on Consultancy page
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <Checkbox
                  checked={addToFormChecklist}
                  onChange={(e) => setAddToFormChecklist(e.target.checked)}
                />
                Show as a checkbox in Inquiry Form
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="consultancy"
                isLoading={saving}
                onClick={() => void handleSubmit()}
              >
                {editingId ? (
                  <Save className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                {editingId ? "Save Changes" : "Add New Service"}
              </Button>
              {editingId ? (
                <Button variant="outline" onClick={resetForm}>
                  <X className="h-4 w-4" aria-hidden="true" /> Cancel Edit
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-semibold text-charcoal">
            Your Services &amp; Vendor Types ({categories.length})
          </h2>
          <p className="text-xs text-muted">
            Everything listed here appears on the Consultancy page, in the Form
            Checkboxes, and in City Vendors.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {categories.map((cat, index) => {
            const visible = cat.isVisible !== false;
            const vendorCount = countVendorsForCategory(cat.name);

            return (
              <Card
                key={cat.id}
                className={visible ? "bg-surface" : "bg-ivory opacity-75"}
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-indigo/10 text-indigo">
                        <ConsultancyCategoryIcon icon={cat.icon} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-semibold text-sm text-charcoal">
                            {cat.shortTag || cat.name}
                          </h3>
                          {cat.badge ? (
                            <Badge variant="champagne">{cat.badge}</Badge>
                          ) : null}
                          <StatusBadge
                            status={visible ? "active" : "revoked"}
                            label={visible ? "Visible" : "Hidden"}
                          />
                        </div>
                        {cat.shortTag && cat.shortTag !== cat.name ? (
                          <p className="text-xs text-muted">{cat.name}</p>
                        ) : null}
                        <p className="text-xs text-indigo mt-0.5">
                          {cat.priceLabel ? `${cat.priceLabel} • ` : ""}
                          {cat.turnaround ? `${cat.turnaround} • ` : ""}
                          {vendorCount} vendor{vendorCount === 1 ? "" : "s"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {cat.description ? (
                    <p className="text-xs text-muted leading-relaxed">
                      {cat.description}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-1.5 border-t border-border-subtle pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={index === 0 || saving}
                      aria-label={`Move ${cat.name} up`}
                      onClick={() =>
                        void saveCategoryList(
                          reorderList(categories, index, -1),
                          "Service order updated.",
                        )
                      }
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={index === categories.length - 1 || saving}
                      aria-label={`Move ${cat.name} down`}
                      onClick={() =>
                        void saveCategoryList(
                          reorderList(categories, index, 1),
                          "Service order updated.",
                        )
                      }
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={saving}
                      onClick={() => startEdit(cat)}
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={saving}
                      onClick={() =>
                        void saveCategoryList(
                          categories.map((c) =>
                            c.id === cat.id ? { ...c, isVisible: !visible } : c,
                          ),
                          visible
                            ? `"${cat.shortTag || cat.name}" hidden.`
                            : `"${cat.shortTag || cat.name}" shown.`,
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
                      aria-label={`Delete service ${cat.name}`}
                      onClick={() => {
                        if (editingId === cat.id) resetForm();
                        void saveCategoryList(
                          categories.filter((c) => c.id !== cat.id),
                          `Removed "${cat.shortTag || cat.name}".`,
                        );
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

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
  onSaveConfig,
}: {
  config: ConsultancyConfigSettings;
  suppliers: VendorDirectoryItemDto[];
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

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [shortTag, setShortTag] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [icon, setIcon] = React.useState<ConsultancyIconKey>("briefcase");
  const [badge, setBadge] = React.useState("");
  const [highlights, setHighlights] = React.useState<string[]>([""]);
  const [isVisible, setIsVisible] = React.useState(true);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  function resetForm() {
    setEditingId(null);
    setName("");
    setShortTag("");
    setDescription("");
    setIcon("briefcase");
    setBadge("");
    setHighlights([""]);
    setIsVisible(true);
    setFormError(null);
  }

  function startEdit(cat: ConsultancyVendorCategory) {
    setFormError(null);
    setEditingId(cat.id);
    setName(cat.name);
    setShortTag(cat.shortTag ?? "");
    setDescription(cat.description);
    setIcon(cat.icon ?? "briefcase");
    setBadge(cat.badge ?? "");
    setHighlights(
      cat.highlights && cat.highlights.length > 0 ? [...cat.highlights] : [""],
    );
    setIsVisible(cat.isVisible !== false);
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
    if (name.trim().length < 2) {
      setFormError("Please enter a category / service name.");
      return;
    }

    const cleanHighlights = highlights.map((h) => h.trim()).filter(Boolean);
    const nextItem: ConsultancyVendorCategory = {
      id: editingId ?? makeConsultancyUid("cat"),
      name: name.trim(),
      shortTag: shortTag.trim() || undefined,
      description: description.trim(),
      icon,
      badge: badge.trim() || undefined,
      highlights: cleanHighlights,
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
        ? `Updated category "${nextItem.shortTag || nextItem.name}".`
        : `Added new category "${nextItem.shortTag || nextItem.name}".`,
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
              ? `Edit Vendor / Service Category: ${shortTag || name}`
              : "Add New Vendor / Service Category"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {formError ? <Alert variant="error">{formError}</Alert> : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <FormField
              label="Short Tag / Common Name"
              htmlFor="cat-short"
              hint="e.g. Perfumery House, Packaging Wala, Coating, Website Developer"
            >
              <Input
                id="cat-short"
                placeholder="e.g. Website Developer"
                value={shortTag}
                onChange={(e) => setShortTag(e.target.value)}
              />
            </FormField>

            <FormField
              label="Full Directory Category Name"
              htmlFor="cat-name"
              required
              hint="Used in directory filter & vendor dropdown"
            >
              <Input
                id="cat-name"
                placeholder="e.g. Website Developer & E-Commerce"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>

            <FormField label="Card Icon" htmlFor="cat-icon">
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
              label="Optional Corner Badge"
              htmlFor="cat-badge"
              hint="Leave blank for none (e.g. New, Popular)"
            >
              <Input
                id="cat-badge"
                placeholder="e.g. New or Popular"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
              />
            </FormField>
          </div>

          <FormField label="Service Description" htmlFor="cat-desc">
            <Textarea
              id="cat-desc"
              rows={2}
              placeholder="Explain what this vendor / service provides..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>

          <div className="space-y-2 rounded-lg border border-border-subtle bg-champagne-soft/25 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Card Sub-Points / Highlights (
                {highlights.filter((h) => h.trim()).length})
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setHighlights([...highlights, ""])}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Bullet
              </Button>
            </div>
            <div className="space-y-2">
              {highlights.map((line, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    aria-label={`Category highlight ${idx + 1}`}
                    placeholder="e.g. Custom Shopify & React D2C sites"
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
                    aria-label="Remove highlight"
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
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <Checkbox
                checked={isVisible}
                onChange={(e) => setIsVisible(e.target.checked)}
              />
              Show this category on the Consultancy page &amp; checklist
            </label>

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
                {editingId ? "Save Category" : "Add Category"}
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
            Configured Vendor &amp; Service Types ({categories.length})
          </h2>
          <p className="text-xs text-muted">
            Hide, reorder, edit, or delete any service category. Active
            categories automatically appear in City Vendors &amp; Consultancy
            Form checklists.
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
                        <p className="text-xs font-mono text-indigo mt-0.5">
                          {vendorCount} active vendor
                          {vendorCount === 1 ? "" : "s"} in directory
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
                          "Category order updated.",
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
                          "Category order updated.",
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
                      aria-label={`Delete category ${cat.name}`}
                      onClick={() => {
                        if (editingId === cat.id) resetForm();
                        void saveCategoryList(
                          categories.filter((c) => c.id !== cat.id),
                          `Deleted category "${cat.shortTag || cat.name}".`,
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

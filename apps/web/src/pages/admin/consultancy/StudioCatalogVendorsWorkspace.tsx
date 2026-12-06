import * as React from "react";
import {
  CheckCircle2,
  Database,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  CategoryMigrationReport,
  ServiceCategoryDto,
  VendorCsvImportReport,
  VendorDirectoryItemDto,
} from "@devashish/shared";
import {
  deleteStudioCategory,
  importVendorsCsv,
  migrateStudioCategories,
  upsertStudioCategory,
  verifyStudioVendor,
} from "@/api";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  FormField,
  Input,
  Textarea,
} from "@/components/ui";
import { getFriendlyErrorMessage } from "@/lib/utils";
import { ConsultancyVendorsTab } from "./ConsultancyVendorsTab";

export function StudioCatalogVendorsWorkspace({
  categories,
  suppliers,
  onSaveEntity,
  onRemoveEntity,
  onReload,
  onNotify,
  onError,
}: {
  categories: ServiceCategoryDto[];
  suppliers: VendorDirectoryItemDto[];
  onSaveEntity: (
    body: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
  onRemoveEntity: (entity: string, id: string, label: string) => Promise<void>;
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [selectedCatId, setSelectedCatId] = React.useState<string>("");
  const [catSearch, setCatSearch] = React.useState("");
  const [catDialogOpen, setCatDialogOpen] = React.useState(false);
  const [editingCat, setEditingCat] = React.useState<ServiceCategoryDto | null>(
    null,
  );
  const [catName, setCatName] = React.useState("");
  const [catShortTag, setCatShortTag] = React.useState("");
  const [catPrice, setCatPrice] = React.useState("");
  const [catTurnaround, setCatTurnaround] = React.useState("");
  const [catDesc, setCatDesc] = React.useState("");

  const [csvDialogOpen, setCsvDialogOpen] = React.useState(false);
  const [csvText, setCsvText] = React.useState(
    "supplierName,category,city,state,phone,supplySpecialty,moqNotes\n",
  );
  const [importReport, setImportReport] =
    React.useState<VendorCsvImportReport | null>(null);
  const [migrationReport, setMigrationReport] =
    React.useState<CategoryMigrationReport | null>(null);
  const [busy, setBusy] = React.useState(false);

  const filteredCats = categories.filter((c) => {
    if (!catSearch.trim()) return true;
    const q = catSearch.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.shortTag ?? "").toLowerCase().includes(q)
    );
  });

  const selectedCat = categories.find((c) => c.id === selectedCatId) ?? null;
  const scopedSuppliers = selectedCat
    ? suppliers.filter(
        (s) => s.category.toLowerCase() === selectedCat.name.toLowerCase(),
      )
    : suppliers;

  function openNewCategory() {
    setEditingCat(null);
    setCatName("");
    setCatShortTag("");
    setCatPrice("");
    setCatTurnaround("");
    setCatDesc("");
    setCatDialogOpen(true);
  }

  function openEditCategory(cat: ServiceCategoryDto) {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatShortTag(cat.shortTag ?? "");
    setCatPrice(cat.priceLabel ?? "");
    setCatTurnaround(cat.turnaround ?? "");
    setCatDesc(cat.description ?? "");
    setCatDialogOpen(true);
  }

  async function handleSaveCategory() {
    if (catName.trim().length < 2) {
      onError("Please enter a category name.");
      return;
    }
    setBusy(true);
    try {
      await upsertStudioCategory({
        ...(editingCat ? { id: editingCat.id } : {}),
        name: catName.trim(),
        shortTag: catShortTag.trim() || null,
        priceLabel: catPrice.trim() || null,
        turnaround: catTurnaround.trim() || null,
        description: catDesc.trim(),
        sortOrder: editingCat?.sortOrder ?? categories.length + 1,
        isVisible: true,
        isActive: true,
      });
      setCatDialogOpen(false);
      onNotify(editingCat ? "Category updated." : "Category added.");
      await onReload();
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Unable to save category."));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteCategory(cat: ServiceCategoryDto) {
    const fallback = categories.find((c) => c.id !== cat.id);
    setBusy(true);
    try {
      await deleteStudioCategory(cat.id, fallback?.id);
      if (selectedCatId === cat.id) setSelectedCatId("");
      onNotify(`Category "${cat.shortTag || cat.name}" removed cleanly.`);
      await onReload();
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Unable to delete category."));
    } finally {
      setBusy(false);
    }
  }

  async function handleRunMigration() {
    setBusy(true);
    try {
      const res = await migrateStudioCategories();
      setMigrationReport(res.report);
      onNotify(
        `Category migration complete: ${res.report.mappedCount} mapped, ${res.report.unmatchedCount} unmatched.`,
      );
      await onReload();
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Category migration failed."));
    } finally {
      setBusy(false);
    }
  }

  async function handleCsvImport() {
    setBusy(true);
    try {
      const res = await importVendorsCsv(csvText);
      setImportReport(res.report);
      onNotify(
        `Imported ${res.report.importedCount} vendors (${res.report.skippedDuplicates} duplicates skipped).`,
      );
      await onReload();
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "CSV import failed."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface p-4">
        <div>
          <p className="text-sm font-semibold text-charcoal">
            Services &amp; Verified Suppliers
          </p>
          <p className="text-xs text-muted">
            Add or edit service categories on the left, then manage supplier
            contacts for each category on the right.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            isLoading={busy}
            title="Sync unlinked legacy vendor categories"
            onClick={() => void handleRunMigration()}
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            Sync Old Records
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCsvDialogOpen(true)}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import CSV
          </Button>
          <Button
            type="button"
            variant="consultancy"
            size="sm"
            onClick={openNewCategory}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Service
          </Button>
        </div>
      </div>

      {migrationReport ? (
        <Alert variant="info" title="Legacy Category Migration Report">
          Processed: {migrationReport.totalProcessed} &bull; Mapped:{" "}
          {migrationReport.mappedCount} &bull; Created Categories:{" "}
          {migrationReport.createdCategories.length} &bull; Duplicates:{" "}
          {migrationReport.duplicateCount} &bull; Unmatched:{" "}
          {migrationReport.unmatchedCount}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT MASTER LIST: SERVICE CATEGORIES */}
        <Card className="lg:col-span-4 bg-surface h-fit">
          <CardHeader className="space-y-3">
            <CardTitle>Service Categories ({categories.length})</CardTitle>
            <Input
              aria-label="Search categories"
              placeholder="Filter categories..."
              value={catSearch}
              onChange={(e) => setCatSearch(e.target.value)}
            />
          </CardHeader>
          <CardContent className="space-y-2">
            <button
              type="button"
              onClick={() => setSelectedCatId("")}
              className={`w-full rounded-md border px-3 py-2 text-left text-xs font-medium cursor-pointer flex items-center justify-between ${
                selectedCatId === ""
                  ? "border-indigo bg-indigo text-surface"
                  : "border-border-subtle bg-ivory hover:bg-champagne-soft"
              }`}
            >
              <span>All Categories</span>
              <span>{suppliers.length}</span>
            </button>

            {filteredCats.map((cat) => {
              const active = selectedCatId === cat.id;
              return (
                <div
                  key={cat.id}
                  className={`rounded-md border p-2.5 space-y-2 ${
                    active
                      ? "border-indigo bg-indigo/5"
                      : "border-border-subtle bg-surface"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedCatId(cat.id)}
                    className="w-full text-left cursor-pointer flex items-start justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-semibold text-charcoal">
                        {cat.shortTag || cat.name}
                      </p>
                      <p className="text-[11px] text-muted">{cat.name}</p>
                    </div>
                    <Badge variant="outline">{cat.verifiedVendorCount}</Badge>
                  </button>
                  <div className="flex gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditCategory(cat)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="locked"
                      size="sm"
                      aria-label={`Delete ${cat.name}`}
                      onClick={() => void handleDeleteCategory(cat)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* RIGHT DETAIL PANE: LINKED VENDORS + VERIFICATION */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-lg border border-border-subtle bg-ivory p-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-charcoal">
              {selectedCat
                ? `${selectedCat.shortTag || selectedCat.name} (${scopedSuppliers.length} vendors)`
                : `All Vendors (${scopedSuppliers.length})`}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {scopedSuppliers.slice(0, 4).map((v) => (
                <Button
                  key={v.id}
                  type="button"
                  size="sm"
                  variant={v.isVerified ? "outline" : "consultancy"}
                  onClick={async () => {
                    await verifyStudioVendor(v.id, {
                      verificationStatus: v.isVerified ? "pending" : "verified",
                      displayApproved: true,
                    });
                    onNotify(
                      v.isVerified
                        ? `${v.supplierName} set to pending review.`
                        : `${v.supplierName} verified.`,
                    );
                    await onReload();
                  }}
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {v.isVerified ? "Verified" : "Approve"}:{" "}
                  {v.supplierName.slice(0, 18)}
                </Button>
              ))}
            </div>
          </div>

          <ConsultancyVendorsTab
            suppliers={scopedSuppliers}
            categories={categories}
            onSaveEntity={onSaveEntity}
            onRemoveEntity={onRemoveEntity}
          />
        </div>
      </div>

      {/* Category Modal */}
      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCat ? "Edit Service Category" : "Add Service Category"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <FormField label="Short Label" htmlFor="sc-short">
              <Input
                id="sc-short"
                placeholder="e.g. Website Developer"
                value={catShortTag}
                onChange={(e) => setCatShortTag(e.target.value)}
              />
            </FormField>
            <FormField label="Full Category Name" htmlFor="sc-name" required>
              <Input
                id="sc-name"
                placeholder="e.g. Website Developer & E-Commerce"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
              />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Starting Price (Optional)" htmlFor="sc-price">
                <Input
                  id="sc-price"
                  placeholder="e.g. Starts ₹9,999"
                  value={catPrice}
                  onChange={(e) => setCatPrice(e.target.value)}
                />
              </FormField>
              <FormField label="Timeline (Optional)" htmlFor="sc-turn">
                <Input
                  id="sc-turn"
                  placeholder="e.g. 7-10 Days"
                  value={catTurnaround}
                  onChange={(e) => setCatTurnaround(e.target.value)}
                />
              </FormField>
            </div>
            <FormField label="Description" htmlFor="sc-desc">
              <Textarea
                id="sc-desc"
                rows={2}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCatDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="consultancy"
                isLoading={busy}
                onClick={() => void handleSaveCategory()}
              >
                Save Category
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* CSV Bulk Import Modal */}
      <Dialog open={csvDialogOpen} onOpenChange={setCsvDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Bulk Import Vendors (CSV)</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-xs text-muted">
              Paste CSV rows below. Duplicates (matching name+city or phone) and
              invalid rows are reported safely without corrupting existing
              records.
            </p>
            <Textarea
              rows={7}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="font-mono text-xs"
            />
            {importReport ? (
              <div className="rounded-md border border-border-subtle bg-ivory p-3 space-y-1 text-xs">
                <p className="font-semibold flex items-center gap-1.5 text-success">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Imported {importReport.importedCount} of{" "}
                  {importReport.totalRows} rows (
                  {importReport.skippedDuplicates} duplicates skipped)
                </p>
                {importReport.invalidRows.map((inv, idx) => (
                  <p key={idx} className="text-locked">
                    Row {inv.rowNumber} ({inv.supplierName}): {inv.reason}
                  </p>
                ))}
              </div>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCsvDialogOpen(false)}
              >
                Close
              </Button>
              <Button
                type="button"
                variant="consultancy"
                isLoading={busy}
                onClick={() => void handleCsvImport()}
              >
                Import CSV
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

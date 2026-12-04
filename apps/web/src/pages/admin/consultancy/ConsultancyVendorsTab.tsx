import * as React from "react";
import { Plus, Trash2, X } from "lucide-react";
import type {
  ConsultancyVendorCategory,
  VendorDirectoryItemDto,
} from "@devashish/shared";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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
import {
  INDIAN_STATE_PRESETS,
  VENDOR_CATEGORY_PRESETS,
} from "./consultancy-presets";

const CUSTOM_CATEGORY = "__custom_category__";
const CUSTOM_STATE = "__custom_state__";

function normalizeOptionalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function ConsultancyVendorsTab({
  suppliers,
  categories = [],
  onSaveEntity,
  onRemoveEntity,
}: {
  suppliers: VendorDirectoryItemDto[];
  categories?: ConsultancyVendorCategory[];
  onSaveEntity: (
    body: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
  onRemoveEntity: (entity: string, id: string, label: string) => Promise<void>;
}) {
  const categoryOptions = React.useMemo(() => {
    const orderedFromConfig = [...categories]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => c.name);
    const fromSuppliers = suppliers.map((s) => s.category);
    const merged = Array.from(
      new Set([
        ...orderedFromConfig,
        ...VENDOR_CATEGORY_PRESETS,
        ...fromSuppliers,
      ]),
    ).filter(Boolean);
    return merged;
  }, [categories, suppliers]);

  const [vId, setVId] = React.useState<string | undefined>(undefined);
  const [vName, setVName] = React.useState("");
  const [vPhone, setVPhone] = React.useState("");
  const [vCategory, setVCategory] = React.useState(
    categoryOptions[0] ?? "Perfume & Attar Suppliers",
  );
  const [vCity, setVCity] = React.useState("Indore");
  const [vState, setVState] = React.useState("Madhya Pradesh");

  // Optional fields
  const [vContact, setVContact] = React.useState("");
  const [vWa, setVWa] = React.useState("");
  const [vEmail, setVEmail] = React.useState("");
  const [vInsta, setVInsta] = React.useState("");
  const [vYt, setVYt] = React.useState("");
  const [vWeb, setVWeb] = React.useState("");
  const [vSpecialty, setVSpecialty] = React.useState("");
  const [vMoq, setVMoq] = React.useState("");

  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [vSearch, setVSearch] = React.useState("");

  const categoryIsPreset = categoryOptions.includes(vCategory);
  const stateIsPreset = INDIAN_STATE_PRESETS.includes(vState);

  const filteredVendors = suppliers.filter((s) => {
    if (!vSearch.trim()) return true;
    const q = vSearch.toLowerCase();
    return (
      s.supplierName.toLowerCase().includes(q) ||
      (s.city ?? "").toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      (s.instagramHandle ?? "").toLowerCase().includes(q)
    );
  });

  function resetVendorForm() {
    setVId(undefined);
    setVName("");
    setVPhone("");
    setVContact("");
    setVWa("");
    setVEmail("");
    setVInsta("");
    setVYt("");
    setVWeb("");
    setVSpecialty("");
    setVMoq("");
    setFormError(null);
  }

  async function handleSubmit() {
    setFormError(null);
    if (vName.trim().length < 2) {
      setFormError("Please enter the Vendor / Agency Name.");
      return;
    }
    if (vPhone.trim().length < 7) {
      setFormError("Please enter a valid Phone Number.");
      return;
    }
    if (vCategory.trim().length < 2) {
      setFormError("Please select a Supply Category.");
      return;
    }
    if (vCity.trim().length < 2) {
      setFormError("Please enter the vendor's City.");
      return;
    }
    if (vState.trim().length < 2) {
      setFormError("Please select or enter the vendor's State.");
      return;
    }

    setSubmitting(true);
    try {
      const ok = await onSaveEntity(
        {
          entity: "supplier",
          ...(vId ? { id: vId } : {}),
          supplierName: vName.trim(),
          phone: vPhone.trim(),
          category: vCategory.trim(),
          city: vCity.trim(),
          state: vState.trim(),
          contactPerson: vContact.trim() || null,
          whatsappNumber: vWa.trim() || vPhone.trim(),
          email: vEmail.trim() || null,
          instagramHandle: vInsta.trim() || null,
          youtubeHandle: vYt.trim() || null,
          websiteUrl: normalizeOptionalUrl(vWeb),
          supplySpecialty: vSpecialty.trim() || null,
          moqNotes: vMoq.trim() || null,
          isVerified: true,
          isActive: true,
        },
        vId ? "Vendor updated." : "Vendor added to directory.",
      );
      if (ok) resetVendorForm();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            {vId ? `Edit Vendor: ${vName}` : "Add Verified City Vendor"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {formError ? <Alert variant="error">{formError}</Alert> : null}

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">
              Required Details
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <FormField
                label="Vendor / Agency Name"
                htmlFor="vd-name"
                required
              >
                <Input
                  id="vd-name"
                  placeholder="e.g. Malwa Bamboo Supply Co."
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                />
              </FormField>

              <FormField label="Phone Number" htmlFor="vd-phone" required>
                <Input
                  id="vd-phone"
                  placeholder="+91 98..."
                  value={vPhone}
                  onChange={(e) => setVPhone(e.target.value)}
                />
              </FormField>

              <FormField label="Supply Category" htmlFor="vd-cat" required>
                <div className="space-y-2">
                  <SelectField
                    id="vd-cat"
                    value={categoryIsPreset ? vCategory : CUSTOM_CATEGORY}
                    onValueChange={(next) =>
                      setVCategory(next === CUSTOM_CATEGORY ? "" : next)
                    }
                    options={[
                      ...categoryOptions.map((c) => ({
                        value: c,
                        label: c,
                      })),
                      { value: CUSTOM_CATEGORY, label: "Other Category..." },
                    ]}
                  />
                  {!categoryIsPreset ? (
                    <Input
                      aria-label="Custom vendor category"
                      placeholder="Type category name..."
                      value={vCategory}
                      onChange={(e) => setVCategory(e.target.value)}
                    />
                  ) : null}
                </div>
              </FormField>

              <FormField label="City" htmlFor="vd-city" required>
                <Input
                  id="vd-city"
                  placeholder="e.g. Indore, Bengaluru"
                  value={vCity}
                  onChange={(e) => setVCity(e.target.value)}
                />
              </FormField>

              <FormField label="State" htmlFor="vd-state" required>
                <div className="space-y-2">
                  <SelectField
                    id="vd-state"
                    value={stateIsPreset ? vState : CUSTOM_STATE}
                    onValueChange={(next) =>
                      setVState(next === CUSTOM_STATE ? "" : next)
                    }
                    options={[
                      ...INDIAN_STATE_PRESETS.map((st) => ({
                        value: st,
                        label: st,
                      })),
                      { value: CUSTOM_STATE, label: "Other State / UT..." },
                    ]}
                  />
                  {!stateIsPreset ? (
                    <Input
                      aria-label="Custom state"
                      placeholder="Type state name..."
                      value={vState}
                      onChange={(e) => setVState(e.target.value)}
                    />
                  ) : null}
                </div>
              </FormField>
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-border-subtle bg-champagne-soft/20 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Optional Details (Social Media, Website &amp; Extra Info)
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <FormField label="Contact Person" htmlFor="vd-contact">
                <Input
                  id="vd-contact"
                  placeholder="Optional"
                  value={vContact}
                  onChange={(e) => setVContact(e.target.value)}
                />
              </FormField>

              <FormField
                label="WhatsApp Number"
                htmlFor="vd-wa"
                hint="Uses phone number if left blank"
              >
                <Input
                  id="vd-wa"
                  placeholder="Optional"
                  value={vWa}
                  onChange={(e) => setVWa(e.target.value)}
                />
              </FormField>

              <FormField label="Email Address" htmlFor="vd-email">
                <Input
                  id="vd-email"
                  type="email"
                  placeholder="Optional"
                  value={vEmail}
                  onChange={(e) => setVEmail(e.target.value)}
                />
              </FormField>

              <FormField label="Website URL" htmlFor="vd-web">
                <Input
                  id="vd-web"
                  placeholder="Optional (e.g. www.vendor.com)"
                  value={vWeb}
                  onChange={(e) => setVWeb(e.target.value)}
                />
              </FormField>

              <FormField label="Instagram Handle" htmlFor="vd-ig">
                <Input
                  id="vd-ig"
                  placeholder="Optional (e.g. @handle)"
                  value={vInsta}
                  onChange={(e) => setVInsta(e.target.value)}
                />
              </FormField>

              <FormField label="YouTube Channel" htmlFor="vd-yt">
                <Input
                  id="vd-yt"
                  placeholder="Optional (e.g. @channel)"
                  value={vYt}
                  onChange={(e) => setVYt(e.target.value)}
                />
              </FormField>

              <FormField label="MOQ & Order Terms" htmlFor="vd-moq">
                <Input
                  id="vd-moq"
                  placeholder="Optional"
                  value={vMoq}
                  onChange={(e) => setVMoq(e.target.value)}
                />
              </FormField>

              <FormField
                label="Supply Specialty"
                htmlFor="vd-spec"
                className="md:col-span-2"
              >
                <Input
                  id="vd-spec"
                  placeholder="Optional (e.g. 8-inch bamboo sticks, rigid boxes)"
                  value={vSpecialty}
                  onChange={(e) => setVSpecialty(e.target.value)}
                />
              </FormField>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="consultancy"
              isLoading={submitting}
              onClick={() => void handleSubmit()}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {vId ? "Save Changes" : "Add Vendor"}
            </Button>
            {vId ? (
              <Button variant="outline" onClick={resetVendorForm}>
                <X className="h-4 w-4" aria-hidden="true" /> Cancel Edit
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Input
        aria-label="Search vendors"
        placeholder="Search vendors by name, city, category, or @handle..."
        value={vSearch}
        onChange={(e) => setVSearch(e.target.value)}
      />

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>City &amp; State</TableHead>
            <TableHead>Vendor &amp; Category</TableHead>
            <TableHead>Phone / Social</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredVendors.map((v) => {
            const active = v.isActive !== false;
            return (
              <TableRow key={v.id}>
                <TableCell>
                  <p className="font-semibold">{v.city ?? "-"}</p>
                  {v.state ? (
                    <p className="text-xs text-muted">{v.state}</p>
                  ) : null}
                </TableCell>
                <TableCell>
                  <p className="font-semibold text-sm">{v.supplierName}</p>
                  <p className="text-xs text-muted">{v.category}</p>
                </TableCell>
                <TableCell className="font-mono text-xs">
                  <p>{v.phone ?? "-"}</p>
                  {v.instagramHandle ? (
                    <p className="text-champagne">{v.instagramHandle}</p>
                  ) : null}
                </TableCell>
                <TableCell>
                  <StatusBadge
                    status={active ? "active" : "revoked"}
                    label={active ? "Active" : "Paused"}
                  />
                </TableCell>
                <TableCell className="flex flex-wrap gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFormError(null);
                      setVId(v.id);
                      setVName(v.supplierName);
                      setVPhone(v.phone ?? "");
                      setVCategory(v.category);
                      setVCity(v.city ?? "");
                      setVState(v.state ?? "");
                      setVContact(v.contactPerson ?? "");
                      setVWa(v.whatsappNumber ?? "");
                      setVEmail(v.email ?? "");
                      setVInsta(v.instagramHandle ?? "");
                      setVYt(v.youtubeHandle ?? "");
                      setVWeb(v.websiteUrl ?? "");
                      setVSpecialty(v.supplySpecialty ?? "");
                      setVMoq(v.moqNotes ?? "");
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void onSaveEntity(
                        {
                          entity: "supplier",
                          id: v.id,
                          supplierName: v.supplierName,
                          category: v.category,
                          city: v.city,
                          state: v.state,
                          contactPerson: v.contactPerson,
                          phone: v.phone,
                          whatsappNumber: v.whatsappNumber,
                          email: v.email,
                          instagramHandle: v.instagramHandle,
                          youtubeHandle: v.youtubeHandle,
                          websiteUrl: v.websiteUrl,
                          supplySpecialty: v.supplySpecialty,
                          moqNotes: v.moqNotes,
                          isVerified: v.isVerified,
                          isActive: !active,
                        },
                        active ? "Vendor paused." : "Vendor activated.",
                      )
                    }
                  >
                    {active ? "Pause" : "Activate"}
                  </Button>
                  <Button
                    variant="locked"
                    size="sm"
                    aria-label={`Delete vendor ${v.supplierName}`}
                    onClick={() =>
                      void onRemoveEntity("supplier", v.id, "Vendor")
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

import * as React from "react";
import { Plus, Save, Trash2, Upload } from "lucide-react";
import type { ConsultancyConfigSettings } from "@devashish/shared";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@/components/ui";
import { apiFetch } from "@/lib/api";

interface AdminConsultancyPayload {
  consultancyConfig: ConsultancyConfigSettings;
  packages: Array<{
    id: string;
    name: string;
    slug: string;
    tagline: string | null;
    priceInr: number;
    validityDays: number | null;
    featuresJson: string[];
    consultationCredits: number;
    liveClassQuota: number;
    sortOrder: number;
    isFeatured: boolean;
    isActive: boolean;
    packageModules: Array<{ moduleId: string }>;
  }>;
  modules: Array<{
    id: string;
    moduleNumber: number;
    title: string;
    summary: string | null;
    isPublished: boolean;
  }>;
  lessons: Array<{
    id: string;
    moduleId: string;
    title: string;
    videoPath: string | null;
    contentMd: string | null;
    isPublished: boolean;
  }>;
  resources: Array<{
    id: string;
    lessonId: string;
    moduleId: string;
    title: string;
    resourceType: string;
  }>;
  suppliers: Array<{
    id: string;
    supplierName: string;
    category: string;
    city: string | null;
    state: string | null;
    contactPerson: string | null;
    phone: string | null;
    whatsappNumber: string | null;
    email: string | null;
    instagramHandle: string | null;
    youtubeHandle: string | null;
    websiteUrl: string | null;
    supplySpecialty: string | null;
    moqNotes: string | null;
    isVerified: boolean;
    isActive: boolean;
  }>;
  liveClasses: Array<{
    id: string;
    packageId: string;
    title: string;
    scheduledAt: string;
    meetingUrl: string;
    status: string;
  }>;
  bookings: Array<{
    id: string;
    userId: string;
    topic: string;
    slotAt: string;
    status: string;
    meetingUrl: string | null;
  }>;
}

export function AdminConsultancyPage() {
  const [data, setData] = React.useState<AdminConsultancyPayload>({
    consultancyConfig: {},
    packages: [],
    modules: [],
    lessons: [],
    resources: [],
    suppliers: [],
    liveClasses: [],
    bookings: [],
  });
  const [msg, setMsg] = React.useState<string | null>(null);

  // 1. Page Copy & Settings State
  const [cfg, setCfg] = React.useState<ConsultancyConfigSettings>({});
  const [benefitsText, setBenefitsText] = React.useState("");

  // 2. Package Form State
  const [pkgId, setPkgId] = React.useState<string | undefined>(undefined);
  const [pkgName, setPkgName] = React.useState("");
  const [pkgSlug, setPkgSlug] = React.useState("");
  const [pkgTagline, setPkgTagline] = React.useState("");
  const [pkgPrice, setPkgPrice] = React.useState("4999");
  const [pkgDays, setPkgDays] = React.useState("365");
  const [pkgCredits, setPkgCredits] = React.useState("3");
  const [pkgQuota, setPkgQuota] = React.useState("8");
  const [pkgFeaturesText, setPkgFeaturesText] = React.useState("");
  const [pkgFeatured, setPkgFeatured] = React.useState(false);

  // 3. Vendor / Supplier Form State
  const [vId, setVId] = React.useState<string | undefined>(undefined);
  const [vName, setVName] = React.useState("");
  const [vCity, setVCity] = React.useState("Indore");
  const [vState, setVState] = React.useState("Madhya Pradesh");
  const [vCategory, setVCategory] = React.useState("Perfume & Attar Suppliers");
  const [vContact, setVContact] = React.useState("");
  const [vPhone, setVPhone] = React.useState("");
  const [vWa, setVWa] = React.useState("");
  const [vEmail, setVEmail] = React.useState("");
  const [vInsta, setVInsta] = React.useState("");
  const [vYt, setVYt] = React.useState("");
  const [vWeb, setVWeb] = React.useState("");
  const [vSpecialty, setVSpecialty] = React.useState("");
  const [vMoq, setVMoq] = React.useState("");
  const [vSearch, setVSearch] = React.useState("");

  // 4. Modules & Lessons & R2 State
  const [modNum, setModNum] = React.useState("1");
  const [modTitle, setModTitle] = React.useState("");
  const [modSummary, setModSummary] = React.useState("");
  const [lesModId, setLesModId] = React.useState("");
  const [lesTitle, setLesTitle] = React.useState("");
  const [lesMd, setLesMd] = React.useState("");
  const [uploadedKey, setUploadedKey] = React.useState("");

  // 5. Live Class State
  const [clsPkgId, setClsPkgId] = React.useState("");
  const [clsTitle, setClsTitle] = React.useState("");
  const [clsSlot, setClsSlot] = React.useState("");
  const [clsUrl, setClsUrl] = React.useState("");

  const load = React.useCallback(() => {
    apiFetch<AdminConsultancyPayload>("/api/admin/consultancy")
      .then((res) => {
        setData(res.data);
        setCfg(res.data.consultancyConfig ?? {});
        setBenefitsText(
          (res.data.consultancyConfig?.benefitsList ?? []).join("\n"),
        );
        if (!lesModId && res.data.modules[0]) {
          setLesModId(res.data.modules[0].id);
        }
        if (!clsPkgId && res.data.packages[0]) {
          setClsPkgId(res.data.packages[0].id);
        }
      })
      .catch(() => {});
  }, [lesModId, clsPkgId]);

  React.useEffect(() => {
    load();
  }, [load]);

  async function saveEntity(body: Record<string, unknown>, message: string) {
    await apiFetch("/api/admin/consultancy", {
      method: "POST",
      body: JSON.stringify(body),
    });
    setMsg(message);
    load();
  }

  async function removeEntity(entity: string, id: string, label: string) {
    await apiFetch(`/api/admin/consultancy?entity=${entity}&id=${id}`, {
      method: "DELETE",
    });
    setMsg(`${label} removed.`);
    load();
  }

  async function uploadPrivateR2(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bucket", "private");
    const res = await apiFetch<{ key: string }>("/api/admin/storage/upload", {
      method: "POST",
      body: fd,
    });
    setUploadedKey(res.data.key);
    setMsg(`Uploaded private R2 key: ${res.data.key}`);
  }

  const filteredVendors = data.suppliers.filter((s) => {
    if (!vSearch.trim()) return true;
    const q = vSearch.toLowerCase();
    return (
      s.supplierName.toLowerCase().includes(q) ||
      (s.city ?? "").toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      (s.instagramHandle ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo">
          Complete Consultancy Command Center
        </p>
        <h1 className="font-serif text-3xl font-semibold">
          Consultancy, Vendor Directory &amp; Subscription Control
        </h1>
      </div>

      {msg ? (
        <div className="rounded border border-success/30 bg-success-soft px-4 py-2 text-xs font-medium text-success">
          {msg}
        </div>
      ) : null}

      <Tabs defaultValue="copy">
        <TabsList className="flex flex-wrap gap-1">
          <TabsTrigger value="copy">Page Copy &amp; Labels</TabsTrigger>
          <TabsTrigger value="vendors">
            City Vendors ({data.suppliers.length})
          </TabsTrigger>
          <TabsTrigger value="plans">
            Plans ({data.packages.length})
          </TabsTrigger>
          <TabsTrigger value="classes">
            Live Q&amp;A ({data.liveClasses.length})
          </TabsTrigger>
          <TabsTrigger value="bookings">
            1-on-1 Bookings ({data.bookings.length})
          </TabsTrigger>
          <TabsTrigger value="modules">
            Modules &amp; Private R2 ({data.modules.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Every Small Consultancy String & Toggle */}
        <TabsContent value="copy">
          <Card>
            <CardHeader>
              <CardTitle>
                Control Every Headline, Button, Lock Notice &amp; Label in
                Consultancy
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <FormField label="Header Portal Title" htmlFor="c-brand">
                  <Input
                    id="c-brand"
                    value={cfg.brandTitle ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, brandTitle: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Back to Store Label" htmlFor="c-back">
                  <Input
                    id="c-back"
                    value={cfg.backToStoreLabel ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, backToStoreLabel: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Header Login CTA" htmlFor="c-hlogin">
                  <Input
                    id="c-hlogin"
                    value={cfg.headerLoginLabel ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, headerLoginLabel: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Header Plans CTA" htmlFor="c-hplans">
                  <Input
                    id="c-hplans"
                    value={cfg.headerPlansLabel ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, headerPlansLabel: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Hero Eyebrow" htmlFor="c-heyebrow">
                  <Input
                    id="c-heyebrow"
                    value={cfg.heroEyebrow ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, heroEyebrow: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Hero Headline" htmlFor="c-hhead">
                  <Input
                    id="c-hhead"
                    value={cfg.heroHeadline ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, heroHeadline: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Hero Primary CTA" htmlFor="c-hpcta">
                  <Input
                    id="c-hpcta"
                    value={cfg.heroPrimaryCtaLabel ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, heroPrimaryCtaLabel: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Hero Secondary CTA" htmlFor="c-hscta">
                  <Input
                    id="c-hscta"
                    value={cfg.heroSecondaryCtaLabel ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, heroSecondaryCtaLabel: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Benefits List Heading" htmlFor="c-bhead">
                  <Input
                    id="c-bhead"
                    value={cfg.benefitsHeading ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, benefitsHeading: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="City Preview Ledger Title" htmlFor="c-lhead">
                  <Input
                    id="c-lhead"
                    value={cfg.ledgerHeading ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, ledgerHeading: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Locked Contact Badge Text" htmlFor="c-lock">
                  <Input
                    id="c-lock"
                    value={cfg.lockedContactLabel ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, lockedContactLabel: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Public Teaser Rows Limit" htmlFor="c-rows">
                  <Input
                    id="c-rows"
                    type="number"
                    value={cfg.previewRowLimit ?? 6}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        previewRowLimit: Number(e.target.value) || 6,
                      })
                    }
                  />
                </FormField>
                <FormField label="Plans Section Title" htmlFor="c-phead">
                  <Input
                    id="c-phead"
                    value={cfg.plansHeading ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, plansHeading: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Locked Portal Title" htmlFor="c-lportal">
                  <Input
                    id="c-lportal"
                    value={cfg.portalLockedTitle ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, portalLockedTitle: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Consultancy Footer Title" htmlFor="c-ftitle">
                  <Input
                    id="c-ftitle"
                    value={cfg.footerTitle ?? ""}
                    onChange={(e) =>
                      setCfg({ ...cfg, footerTitle: e.target.value })
                    }
                  />
                </FormField>
              </div>

              <FormField label="Hero Subheadline" htmlFor="c-hsub">
                <Textarea
                  id="c-hsub"
                  rows={2}
                  value={cfg.heroSubheadline ?? ""}
                  onChange={(e) =>
                    setCfg({ ...cfg, heroSubheadline: e.target.value })
                  }
                />
              </FormField>

              <FormField
                label="Membership Benefits Bullets (One item per line)"
                htmlFor="c-blist"
              >
                <Textarea
                  id="c-blist"
                  rows={4}
                  value={benefitsText}
                  onChange={(e) => setBenefitsText(e.target.value)}
                />
              </FormField>

              <FormField
                label="Subscriber Locked Portal Message"
                htmlFor="c-ldesc"
              >
                <Textarea
                  id="c-ldesc"
                  rows={2}
                  value={cfg.portalLockedDescription ?? ""}
                  onChange={(e) =>
                    setCfg({ ...cfg, portalLockedDescription: e.target.value })
                  }
                />
              </FormField>

              <label className="inline-flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={cfg.enableCsvExport !== false}
                  onChange={(e) =>
                    setCfg({ ...cfg, enableCsvExport: e.target.checked })
                  }
                />
                Allow Active Subscribers to Export City Vendors CSV
              </label>

              <div>
                <Button
                  variant="consultancy"
                  onClick={() =>
                    saveEntity(
                      {
                        entity: "consultancy_config",
                        config: {
                          ...cfg,
                          benefitsList: benefitsText
                            .split("\n")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        },
                      },
                      "Consultancy site settings & copy saved.",
                    )
                  }
                >
                  <Save className="h-4 w-4" /> Save Consultancy Site Config
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: Full City Vendors & Social Handles Manager */}
        <TabsContent value="vendors" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>
                {vId
                  ? "Edit Verified City Vendor"
                  : "Add Verified City Vendor & Social Handles"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <Input
                  placeholder="Vendor / Agency Name *"
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                />
                <Input
                  placeholder="City * (e.g. Indore, Bengaluru)"
                  value={vCity}
                  onChange={(e) => setVCity(e.target.value)}
                />
                <Input
                  placeholder="State"
                  value={vState}
                  onChange={(e) => setVState(e.target.value)}
                />
                <Input
                  placeholder="Category * (e.g. Bamboo Sticks & Charcoal)"
                  value={vCategory}
                  onChange={(e) => setVCategory(e.target.value)}
                />
                <Input
                  placeholder="Contact Person"
                  value={vContact}
                  onChange={(e) => setVContact(e.target.value)}
                />
                <Input
                  placeholder="Phone Number (+91 ...)"
                  value={vPhone}
                  onChange={(e) => setVPhone(e.target.value)}
                />
                <Input
                  placeholder="WhatsApp Number (+91 ...)"
                  value={vWa}
                  onChange={(e) => setVWa(e.target.value)}
                />
                <Input
                  placeholder="Email"
                  value={vEmail}
                  onChange={(e) => setVEmail(e.target.value)}
                />
                <Input
                  placeholder="Instagram Handle (@handle)"
                  value={vInsta}
                  onChange={(e) => setVInsta(e.target.value)}
                />
                <Input
                  placeholder="YouTube Channel (@channel)"
                  value={vYt}
                  onChange={(e) => setVYt(e.target.value)}
                />
                <Input
                  placeholder="Website URL (https://...)"
                  value={vWeb}
                  onChange={(e) => setVWeb(e.target.value)}
                />
                <Input
                  placeholder="MOQ & Terms Notes"
                  value={vMoq}
                  onChange={(e) => setVMoq(e.target.value)}
                />
              </div>
              <Input
                placeholder="Supply Specialty (e.g. 8-inch bamboo sticks, rigid boxes, reels ads)"
                value={vSpecialty}
                onChange={(e) => setVSpecialty(e.target.value)}
              />
              <div className="flex gap-2">
                <Button
                  variant="consultancy"
                  onClick={async () => {
                    await saveEntity(
                      {
                        entity: "supplier",
                        ...(vId ? { id: vId } : {}),
                        supplierName: vName,
                        city: vCity || null,
                        state: vState || null,
                        category: vCategory,
                        contactPerson: vContact || null,
                        phone: vPhone || null,
                        whatsappNumber: vWa || vPhone || null,
                        email: vEmail || null,
                        instagramHandle: vInsta || null,
                        youtubeHandle: vYt || null,
                        websiteUrl: vWeb || null,
                        supplySpecialty: vSpecialty || null,
                        moqNotes: vMoq || null,
                        isVerified: true,
                        isActive: true,
                      },
                      vId
                        ? "Vendor updated."
                        : "Vendor published to directory.",
                    );
                    setVId(undefined);
                    setVName("");
                    setVContact("");
                    setVPhone("");
                    setVWa("");
                    setVEmail("");
                    setVInsta("");
                    setVYt("");
                    setVWeb("");
                    setVSpecialty("");
                    setVMoq("");
                  }}
                >
                  <Plus className="h-4 w-4" />{" "}
                  {vId ? "Save Changes" : "Publish City Vendor"}
                </Button>
                {vId ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setVId(undefined);
                      setVName("");
                    }}
                  >
                    Cancel Edit
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Input
            placeholder="Filter vendors by name, city, category, or @handle..."
            value={vSearch}
            onChange={(e) => setVSearch(e.target.value)}
          />

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>City</TableHead>
                <TableHead>Vendor &amp; Category</TableHead>
                <TableHead>Phone / Social</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVendors.map((v) => (
                <TableRow key={v.id}>
                  <TableCell className="font-semibold">
                    {v.city ?? "-"}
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
                    <Badge variant={v.isActive ? "success" : "locked"}>
                      {v.isActive ? "Active" : "Paused"}
                    </Badge>
                  </TableCell>
                  <TableCell className="flex flex-wrap gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setVId(v.id);
                        setVName(v.supplierName);
                        setVCity(v.city ?? "");
                        setVState(v.state ?? "");
                        setVCategory(v.category);
                        setVContact(v.contactPerson ?? "");
                        setVPhone(v.phone ?? "");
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
                        saveEntity(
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
                            isActive: !v.isActive,
                          },
                          v.isActive ? "Vendor paused." : "Vendor activated.",
                        )
                      }
                    >
                      {v.isActive ? "Pause" : "Activate"}
                    </Button>
                    <Button
                      variant="locked"
                      size="sm"
                      onClick={() => removeEntity("supplier", v.id, "Vendor")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        {/* TAB 3: Full Subscription Plans Manager */}
        <TabsContent value="plans" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>
                {pkgId ? "Edit Subscription Plan" : "Create Subscription Plan"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <Input
                  placeholder="Plan Name *"
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                />
                <Input
                  placeholder="Slug *"
                  value={pkgSlug}
                  onChange={(e) => setPkgSlug(e.target.value)}
                />
                <Input
                  placeholder="Tagline"
                  value={pkgTagline}
                  onChange={(e) => setPkgTagline(e.target.value)}
                />
                <Input
                  placeholder="Price INR *"
                  type="number"
                  value={pkgPrice}
                  onChange={(e) => setPkgPrice(e.target.value)}
                />
                <Input
                  placeholder="Validity Days (e.g. 365)"
                  type="number"
                  value={pkgDays}
                  onChange={(e) => setPkgDays(e.target.value)}
                />
                <Input
                  placeholder="1-on-1 Credits"
                  type="number"
                  value={pkgCredits}
                  onChange={(e) => setPkgCredits(e.target.value)}
                />
              </div>
              <Textarea
                rows={4}
                placeholder="Features list (1 line per bullet)"
                value={pkgFeaturesText}
                onChange={(e) => setPkgFeaturesText(e.target.value)}
              />
              <label className="inline-flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={pkgFeatured}
                  onChange={(e) => setPkgFeatured(e.target.checked)}
                />
                Highlight as Recommended / Popular Plan
              </label>
              <div className="flex gap-2">
                <Button
                  variant="consultancy"
                  onClick={async () => {
                    await saveEntity(
                      {
                        entity: "package",
                        ...(pkgId ? { id: pkgId } : {}),
                        name: pkgName,
                        slug: pkgSlug,
                        tagline: pkgTagline || null,
                        priceInr: Number(pkgPrice),
                        validityDays: pkgDays ? Number(pkgDays) : null,
                        featuresJson: pkgFeaturesText
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean),
                        consultationCredits: Number(pkgCredits) || 0,
                        liveClassQuota: Number(pkgQuota) || 0,
                        isFeatured: pkgFeatured,
                        isActive: true,
                        moduleIds: data.modules.map((m) => m.id),
                      },
                      pkgId ? "Plan updated." : "Subscription plan created.",
                    );
                    setPkgId(undefined);
                    setPkgName("");
                    setPkgSlug("");
                    setPkgTagline("");
                    setPkgFeaturesText("");
                  }}
                >
                  <Save className="h-4 w-4" />{" "}
                  {pkgId ? "Update Plan" : "Save Plan"}
                </Button>
                {pkgId ? (
                  <Button variant="outline" onClick={() => setPkgId(undefined)}>
                    Cancel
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
                <TableHead>Validity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.packages.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <p className="font-semibold">{p.name}</p>
                    <p className="font-mono text-xs text-muted">{p.slug}</p>
                  </TableCell>
                  <TableCell className="font-mono">
                    ₹{p.priceInr.toLocaleString("en-IN")}
                  </TableCell>
                  <TableCell>{p.validityDays ?? "Lifetime"} days</TableCell>
                  <TableCell>
                    <Badge variant={p.isActive ? "success" : "locked"}>
                      {p.isActive ? "Active" : "Hidden"}
                    </Badge>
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
                        setPkgDays(
                          p.validityDays ? String(p.validityDays) : "",
                        );
                        setPkgCredits(String(p.consultationCredits));
                        setPkgQuota(String(p.liveClassQuota));
                        setPkgFeaturesText((p.featuresJson ?? []).join("\n"));
                        setPkgFeatured(p.isFeatured);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="locked"
                      size="sm"
                      onClick={() => removeEntity("package", p.id, "Plan")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        {/* TAB 4: Live Q&A Sessions */}
        <TabsContent value="classes" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Schedule Live Q&amp;A / Sourcing Session</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <select
                  value={clsPkgId}
                  onChange={(e) => setClsPkgId(e.target.value)}
                  className="h-10 rounded border border-border-strong bg-surface px-3 text-sm"
                >
                  {data.packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <Input
                  placeholder="Session Title"
                  value={clsTitle}
                  onChange={(e) => setClsTitle(e.target.value)}
                />
                <Input
                  type="datetime-local"
                  value={clsSlot}
                  onChange={(e) => setClsSlot(e.target.value)}
                />
                <Input
                  placeholder="Meeting URL (https://meet.google.com/...)"
                  value={clsUrl}
                  onChange={(e) => setClsUrl(e.target.value)}
                />
              </div>
              <Button
                variant="consultancy"
                onClick={async () => {
                  await saveEntity(
                    {
                      entity: "live_class",
                      packageId: clsPkgId,
                      title: clsTitle,
                      scheduledAt: new Date(clsSlot).toISOString(),
                      meetingUrl: clsUrl,
                      status: "scheduled",
                    },
                    "Live workshop scheduled.",
                  );
                  setClsTitle("");
                  setClsUrl("");
                }}
              >
                <Plus className="h-4 w-4" /> Schedule Live Session
              </Button>
            </CardContent>
          </Card>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.liveClasses.map((cls) => (
                <TableRow key={cls.id}>
                  <TableCell className="font-semibold">{cls.title}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {new Date(cls.scheduledAt).toLocaleString("en-IN")}
                  </TableCell>
                  <TableCell>
                    <Badge variant="indigo">{cls.status}</Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="locked"
                      size="sm"
                      onClick={() =>
                        removeEntity("live_class", cls.id, "Live session")
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        {/* TAB 5: 1-on-1 Advisory Bookings */}
        <TabsContent value="bookings">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Topic</TableHead>
                <TableHead>Requested Slot</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Update</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.bookings.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-semibold">{b.topic}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {new Date(b.slotAt).toLocaleString("en-IN")}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        b.status === "confirmed" || b.status === "completed"
                          ? "success"
                          : "default"
                      }
                    >
                      {b.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <select
                      value={b.status}
                      onChange={(e) =>
                        saveEntity(
                          {
                            entity: "booking_status",
                            id: b.id,
                            status: e.target.value,
                          },
                          "Booking status updated.",
                        )
                      }
                      className="rounded border border-border-strong px-2 py-1 text-xs"
                    >
                      <option value="pending">pending</option>
                      <option value="confirmed">confirmed</option>
                      <option value="completed">completed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        {/* TAB 6: Modules, Blueprints & Private R2 Storage */}
        <TabsContent value="modules" className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Add Business Setup Module</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  type="number"
                  placeholder="Module #"
                  value={modNum}
                  onChange={(e) => setModNum(e.target.value)}
                />
                <Input
                  placeholder="Module Title"
                  value={modTitle}
                  onChange={(e) => setModTitle(e.target.value)}
                />
                <Textarea
                  rows={2}
                  placeholder="Summary"
                  value={modSummary}
                  onChange={(e) => setModSummary(e.target.value)}
                />
                <Button
                  variant="consultancy"
                  onClick={() =>
                    saveEntity(
                      {
                        entity: "module",
                        moduleNumber: Number(modNum) || 1,
                        title: modTitle,
                        summary: modSummary || null,
                        isPublished: true,
                      },
                      "Setup module saved.",
                    )
                  }
                >
                  Save Module
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Add Blueprint / Lesson</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <select
                  value={lesModId}
                  onChange={(e) => setLesModId(e.target.value)}
                  className="h-10 w-full rounded border border-border-strong bg-surface px-3 text-sm"
                >
                  {data.modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      #{m.moduleNumber} {m.title}
                    </option>
                  ))}
                </select>
                <Input
                  placeholder="Blueprint / Lesson Title"
                  value={lesTitle}
                  onChange={(e) => setLesTitle(e.target.value)}
                />
                <Textarea
                  rows={2}
                  placeholder="Markdown Notes / Sourcing SOP"
                  value={lesMd}
                  onChange={(e) => setLesMd(e.target.value)}
                />
                <Button
                  variant="consultancy"
                  onClick={() =>
                    saveEntity(
                      {
                        entity: "lesson",
                        moduleId: lesModId,
                        title: lesTitle,
                        videoPath: uploadedKey || null,
                        contentMd: lesMd || null,
                        isPublished: true,
                      },
                      "Lesson published.",
                    )
                  }
                >
                  Publish Lesson
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Upload to Private R2 Bucket</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-indigo cursor-pointer">
                  <Upload className="h-4 w-4" />
                  <span>Select Private PDF / Video</span>
                  <input
                    type="file"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void uploadPrivateR2(file);
                    }}
                  />
                </label>
                {uploadedKey ? (
                  <p className="font-mono text-xs text-success break-all">
                    R2 Private Key: {uploadedKey}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function AdminStudentsPage() {
  const [data, setData] = React.useState<{
    students: Array<{ id: string; name: string; email: string }>;
    enrollments: Array<{ id: string; userId: string; status: string }>;
    packages: Array<{ id: string; name: string }>;
  }>({ students: [], enrollments: [], packages: [] });
  const [userId, setUserId] = React.useState("");
  const [packageId, setPackageId] = React.useState("");

  const load = React.useCallback(() => {
    apiFetch<typeof data>("/api/admin/students")
      .then((res) => {
        setData(res.data);
        if (!userId && res.data.students[0]) setUserId(res.data.students[0].id);
        if (!packageId && res.data.packages[0])
          setPackageId(res.data.packages[0].id);
      })
      .catch(() => {});
  }, [userId, packageId]);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">
        Subscribers &amp; Access Control
      </h1>
      <Card>
        <CardContent className="p-5 flex flex-wrap gap-3 items-center">
          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="h-10 rounded border px-3 text-sm"
          >
            {data.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.email}
              </option>
            ))}
          </select>
          <select
            value={packageId}
            onChange={(e) => setPackageId(e.target.value)}
            className="h-10 rounded border px-3 text-sm"
          >
            {data.packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <Button
            variant="primary"
            onClick={async () => {
              await apiFetch("/api/admin/students", {
                method: "POST",
                body: JSON.stringify({ userId, packageId, validityDays: 365 }),
              });
              load();
            }}
          >
            Grant Manual Subscription
          </Button>
        </CardContent>
      </Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Enrollment ID</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.enrollments.map((enr) => (
            <TableRow key={enr.id}>
              <TableCell className="font-mono text-xs">{enr.id}</TableCell>
              <TableCell>
                <Badge variant={enr.status === "active" ? "success" : "locked"}>
                  {enr.status}
                </Badge>
              </TableCell>
              <TableCell>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await apiFetch("/api/admin/students", {
                      method: "PATCH",
                      body: JSON.stringify({
                        enrollmentId: enr.id,
                        status: enr.status === "active" ? "revoked" : "active",
                      }),
                    });
                    load();
                  }}
                >
                  {enr.status === "active" ? "Revoke" : "Activate"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function AdminPaymentsPage() {
  const [data, setData] = React.useState<{
    payments: Array<{
      id: string;
      razorpayOrderId: string;
      amountPaise: number;
      status: string;
    }>;
    webhookEvents: Array<{ id: string; eventId: string; eventType: string }>;
  }>({ payments: [], webhookEvents: [] });

  const load = React.useCallback(() => {
    apiFetch<typeof data>("/api/admin/payments")
      .then((res) => setData(res.data))
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">
        Razorpay Payments &amp; Webhooks
      </h1>
      <Tabs defaultValue="payments">
        <TabsList>
          <TabsTrigger value="payments">
            Payments ({data.payments.length})
          </TabsTrigger>
          <TabsTrigger value="webhooks">
            Webhooks ({data.webhookEvents.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="payments">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-xs">
                    {p.razorpayOrderId}
                  </TableCell>
                  <TableCell className="font-mono">
                    ₹{(p.amountPaise / 100).toLocaleString("en-IN")}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={p.status === "captured" ? "success" : "locked"}
                    >
                      {p.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {p.status === "captured" ? (
                      <Button
                        variant="locked"
                        size="sm"
                        onClick={async () => {
                          await apiFetch("/api/admin/payments", {
                            method: "POST",
                            body: JSON.stringify({ paymentId: p.id }),
                          });
                          load();
                        }}
                      >
                        Refund &amp; Revoke
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
        <TabsContent value="webhooks">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event ID</TableHead>
                <TableHead>Type</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.webhookEvents.map((w) => (
                <TableRow key={w.id}>
                  <TableCell className="font-mono text-xs">
                    {w.eventId}
                  </TableCell>
                  <TableCell>{w.eventType}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function AdminUsersPage() {
  const [data, setData] = React.useState<{
    users: Array<{ id: string; email: string; role: string; status: string }>;
    activityLogs: Array<{ id: string; action: string; entityType: string }>;
  }>({ users: [], activityLogs: [] });

  const load = React.useCallback(() => {
    apiFetch<typeof data>("/api/admin/users")
      .then((res) => setData(res.data))
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">
        RBAC Users &amp; Audit Logs
      </h1>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Manage</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.users.map((u) => (
            <TableRow key={u.id}>
              <TableCell className="font-mono text-xs">{u.email}</TableCell>
              <TableCell>
                <Badge variant="default">{u.role}</Badge>
              </TableCell>
              <TableCell>
                <Badge variant={u.status === "active" ? "success" : "locked"}>
                  {u.status}
                </Badge>
              </TableCell>
              <TableCell>
                <select
                  value={u.role}
                  onChange={async (e) => {
                    await apiFetch("/api/admin/users", {
                      method: "PATCH",
                      body: JSON.stringify({
                        userId: u.id,
                        role: e.target.value,
                        status: u.status,
                      }),
                    });
                    load();
                  }}
                  className="rounded border border-border-strong px-2 py-1 text-xs"
                >
                  <option value="student">b2b_member (subscriber)</option>
                  <option value="admin">admin</option>
                  <option value="super_admin">super_admin</option>
                </select>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  Download,
  Edit3,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import type { CompanyIdentitySettings, NavVertical } from "@devashish/shared";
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
import { apiFetch, getApiBaseUrl } from "@/lib/api";

interface AdminCmsPayload {
  homepageSections: Array<{
    id: string;
    sectionKey: string;
    title: string;
    contentJson: Record<string, unknown>;
    sortOrder: number;
    isVisible: boolean;
  }>;
  siteSettings: Array<{ key: string; valueJson: Record<string, unknown> }>;
  navigationItems: Array<{
    id: string;
    vertical: NavVertical;
    label: string;
    href: string;
    sortOrder: number;
    isVisible: boolean;
    openInNewTab: boolean;
  }>;
  cmsPages: Array<{
    id: string;
    slug: string;
    vertical: "main" | "consultancy";
    title: string;
    contentJson: Record<string, unknown>;
    seoTitle: string | null;
    seoDescription: string | null;
    isPublished: boolean;
  }>;
  testimonials: Array<{
    id: string;
    clientName: string;
    companyName: string;
    location: string | null;
    quote: string;
    rating: number;
    isVisible: boolean;
  }>;
  galleryItems: Array<{
    id: string;
    title: string;
    caption: string | null;
    altText: string;
    mediaUrl: string;
    mediaType: "image" | "video";
    category: string;
    sortOrder: number;
    isVisible: boolean;
  }>;
}

export function AdminCmsPage() {
  const [cms, setCms] = React.useState<AdminCmsPayload | null>(null);
  const [msg, setMsg] = React.useState<string | null>(null);

  // Structured Identity & HDFC Bank Form
  const [identity, setIdentity] = React.useState<CompanyIdentitySettings>({});
  const [termsText, setTermsText] = React.useState("");

  // Section inline editor
  const [editingSecKey, setEditingSecKey] = React.useState<string | null>(null);
  const [secTitle, setSecTitle] = React.useState("");
  const [secContentText, setSecContentText] = React.useState("{}");

  // Navigation editor
  const [navId, setNavId] = React.useState<string | undefined>(undefined);
  const [navVertical, setNavVertical] = React.useState<NavVertical>("main");
  const [navLabel, setNavLabel] = React.useState("");
  const [navHref, setNavHref] = React.useState("/");
  const [navSort, setNavSort] = React.useState("1");

  // CMS Page editor
  const [pageSlug, setPageSlug] = React.useState("about");
  const [pageTitle, setPageTitle] = React.useState("");
  const [pageHeadline, setPageHeadline] = React.useState("");
  const [pageBody, setPageBody] = React.useState("");
  const [pagePublished, setPagePublished] = React.useState(true);

  // Gallery & Testimonial forms
  const [galTitle, setGalTitle] = React.useState("");
  const [galAlt, setGalAlt] = React.useState("");
  const [galUrl, setGalUrl] = React.useState("");
  const [galCat, setGalCat] = React.useState("Facility");

  const [revName, setRevName] = React.useState("");
  const [revCompany, setRevCompany] = React.useState("");
  const [revLocation, setRevLocation] = React.useState("");
  const [revQuote, setRevQuote] = React.useState("");

  const load = React.useCallback(() => {
    apiFetch<AdminCmsPayload>("/api/admin/cms")
      .then((res) => {
        setCms(res.data);
        const idSetting = res.data.siteSettings.find(
          (s) => s.key === "company_identity",
        );
        const idVal = (idSetting?.valueJson ?? {}) as CompanyIdentitySettings;
        setIdentity(idVal);
        setTermsText((idVal.terms_conditions ?? []).join("\n"));
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  async function putCms(payload: Record<string, unknown>, message: string) {
    await apiFetch("/api/admin/cms", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    setMsg(message);
    load();
  }

  async function deleteCms(entity: string, id: string, label: string) {
    await apiFetch(`/api/admin/cms?entity=${entity}&id=${id}`, {
      method: "DELETE",
    });
    setMsg(`${label} deleted.`);
    load();
  }

  async function uploadPublicR2(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bucket", "public");
    const res = await apiFetch<{ publicUrl: string | null }>(
      "/api/admin/storage/upload",
      {
        method: "POST",
        body: fd,
      },
    );
    if (res.data.publicUrl) {
      setGalUrl(res.data.publicUrl);
      setMsg("Uploaded image to Cloudflare R2 Public Bucket.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-champagne">
          100% Dynamic CMS Control
        </p>
        <h1 className="font-serif text-3xl font-semibold">
          Website &amp; Brand CMS Manager
        </h1>
      </div>

      {msg ? (
        <div className="rounded border border-success/30 bg-success-soft px-4 py-2 text-xs font-medium text-success">
          {msg}
        </div>
      ) : null}

      <Tabs defaultValue="sections">
        <TabsList className="flex flex-wrap gap-1">
          <TabsTrigger value="sections">Homepage Sections</TabsTrigger>
          <TabsTrigger value="settings">Brand &amp; HDFC Bank</TabsTrigger>
          <TabsTrigger value="navigation">Navigation Menus</TabsTrigger>
          <TabsTrigger value="pages">Info Pages</TabsTrigger>
          <TabsTrigger value="media">Gallery &amp; Reviews</TabsTrigger>
        </TabsList>

        <TabsContent value="sections" className="space-y-4">
          {(cms?.homepageSections ?? []).map((s, idx) => (
            <Card key={s.id}>
              <CardContent className="p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="champagne">{s.sectionKey}</Badge>
                    <span className="font-semibold text-sm">{s.title}</span>
                    <Badge variant={s.isVisible ? "success" : "locked"}>
                      {s.isVisible ? "Visible" : "Hidden"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={idx === 0}
                      onClick={() => {
                        const next = [...(cms?.homepageSections ?? [])];
                        const [m] = next.splice(idx, 1);
                        if (m) next.splice(idx - 1, 0, m);
                        void putCms(
                          {
                            entity: "reorder_sections",
                            orderedIds: next.map((x) => x.id),
                          },
                          "Section order updated.",
                        );
                      }}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={idx === (cms?.homepageSections.length ?? 0) - 1}
                      onClick={() => {
                        const next = [...(cms?.homepageSections ?? [])];
                        const [m] = next.splice(idx, 1);
                        if (m) next.splice(idx + 1, 0, m);
                        void putCms(
                          {
                            entity: "reorder_sections",
                            orderedIds: next.map((x) => x.id),
                          },
                          "Section order updated.",
                        );
                      }}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (editingSecKey === s.sectionKey) {
                          setEditingSecKey(null);
                        } else {
                          setEditingSecKey(s.sectionKey);
                          setSecTitle(s.title);
                          setSecContentText(
                            JSON.stringify(s.contentJson, null, 2),
                          );
                        }
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit Content
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        putCms(
                          {
                            entity: "homepage_section",
                            sectionKey: s.sectionKey,
                            title: s.title,
                            contentJson: s.contentJson,
                            sortOrder: s.sortOrder,
                            isVisible: !s.isVisible,
                          },
                          "Visibility updated.",
                        )
                      }
                    >
                      {s.isVisible ? "Hide" : "Show"}
                    </Button>
                  </div>
                </div>

                {editingSecKey === s.sectionKey ? (
                  <div className="space-y-3 border-t border-border-subtle pt-4">
                    <FormField label="Section Title" htmlFor={`sec-${s.id}`}>
                      <Input
                        id={`sec-${s.id}`}
                        value={secTitle}
                        onChange={(e) => setSecTitle(e.target.value)}
                      />
                    </FormField>
                    <FormField
                      label="Section Content (Headline, Eyebrow, Items, Metrics JSON)"
                      htmlFor={`sec-json-${s.id}`}
                    >
                      <Textarea
                        id={`sec-json-${s.id}`}
                        rows={8}
                        className="font-mono text-xs"
                        value={secContentText}
                        onChange={(e) => setSecContentText(e.target.value)}
                      />
                    </FormField>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        void putCms(
                          {
                            entity: "homepage_section",
                            sectionKey: s.sectionKey,
                            title: secTitle,
                            contentJson: JSON.parse(secContentText),
                            sortOrder: s.sortOrder,
                            isVisible: s.isVisible,
                          },
                          `Updated section "${secTitle}".`,
                        );
                        setEditingSecKey(null);
                      }}
                    >
                      <Save className="h-3.5 w-3.5" /> Save Section
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>
                Business Identity, Addresses &amp; HDFC Bank Account
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <FormField label="Business Name" htmlFor="id-bname">
                  <Input
                    id="id-bname"
                    value={identity.business_name ?? ""}
                    onChange={(e) =>
                      setIdentity({
                        ...identity,
                        business_name: e.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField label="Founder" htmlFor="id-founder">
                  <Input
                    id="id-founder"
                    value={identity.founder ?? ""}
                    onChange={(e) =>
                      setIdentity({ ...identity, founder: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Established Year" htmlFor="id-est">
                  <Input
                    id="id-est"
                    type="number"
                    value={identity.established_year ?? 2002}
                    onChange={(e) =>
                      setIdentity({
                        ...identity,
                        established_year: Number(e.target.value),
                      })
                    }
                  />
                </FormField>
                <FormField label="Phone" htmlFor="id-phone">
                  <Input
                    id="id-phone"
                    value={identity.phone ?? ""}
                    onChange={(e) =>
                      setIdentity({ ...identity, phone: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="WhatsApp Number" htmlFor="id-wa">
                  <Input
                    id="id-wa"
                    value={identity.whatsapp ?? ""}
                    onChange={(e) =>
                      setIdentity({ ...identity, whatsapp: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Primary Email" htmlFor="id-email">
                  <Input
                    id="id-email"
                    value={identity.primary_email ?? ""}
                    onChange={(e) =>
                      setIdentity({
                        ...identity,
                        primary_email: e.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField label="Working Hours" htmlFor="id-hours">
                  <Input
                    id="id-hours"
                    value={identity.working_hours ?? ""}
                    onChange={(e) =>
                      setIdentity({
                        ...identity,
                        working_hours: e.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField label="Palda Factory Address" htmlFor="id-palda">
                  <Input
                    id="id-palda"
                    value={identity.palda_address ?? ""}
                    onChange={(e) =>
                      setIdentity({
                        ...identity,
                        palda_address: e.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField label="Machal Factory Address" htmlFor="id-machal">
                  <Input
                    id="id-machal"
                    value={identity.machal_address ?? ""}
                    onChange={(e) =>
                      setIdentity({
                        ...identity,
                        machal_address: e.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField label="HDFC Account Name" htmlFor="id-aname">
                  <Input
                    id="id-aname"
                    value={identity.bank_account_name ?? ""}
                    onChange={(e) =>
                      setIdentity({
                        ...identity,
                        bank_account_name: e.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField label="Bank Name & Branch" htmlFor="id-bbranch">
                  <Input
                    id="id-bbranch"
                    value={identity.bank_name ?? ""}
                    onChange={(e) =>
                      setIdentity({ ...identity, bank_name: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Account Number" htmlFor="id-anum">
                  <Input
                    id="id-anum"
                    value={identity.bank_account_number ?? ""}
                    onChange={(e) =>
                      setIdentity({
                        ...identity,
                        bank_account_number: e.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField label="IFSC Code" htmlFor="id-ifsc">
                  <Input
                    id="id-ifsc"
                    value={identity.bank_ifsc ?? ""}
                    onChange={(e) =>
                      setIdentity({ ...identity, bank_ifsc: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="UPI Apps" htmlFor="id-upiapps">
                  <Input
                    id="id-upiapps"
                    value={identity.upi_apps ?? ""}
                    onChange={(e) =>
                      setIdentity({ ...identity, upi_apps: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="UPI Number" htmlFor="id-upinum">
                  <Input
                    id="id-upinum"
                    value={identity.upi_number ?? ""}
                    onChange={(e) =>
                      setIdentity({ ...identity, upi_number: e.target.value })
                    }
                  />
                </FormField>
              </div>
              <FormField
                label="Wholesale Terms & Conditions (One rule per line)"
                htmlFor="id-terms"
              >
                <Textarea
                  id="id-terms"
                  rows={5}
                  value={termsText}
                  onChange={(e) => setTermsText(e.target.value)}
                />
              </FormField>
              <Button
                variant="primary"
                onClick={() =>
                  putCms(
                    {
                      entity: "site_setting",
                      key: "company_identity",
                      groupName: "company",
                      valueJson: {
                        ...identity,
                        terms_conditions: termsText
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    },
                    "Brand, address & bank details saved.",
                  )
                }
              >
                <Save className="h-4 w-4" /> Save Identity &amp; Bank Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="navigation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>
                {navId ? "Edit Navigation Link" : "Add Navigation Link"}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-5 items-end">
              <FormField label="Menu" htmlFor="nav-vert">
                <select
                  id="nav-vert"
                  value={navVertical}
                  onChange={(e) =>
                    setNavVertical(e.target.value as NavVertical)
                  }
                  className="h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm"
                >
                  <option value="main">Main Header</option>
                  <option value="consultancy">Consultancy Header</option>
                  <option value="footer">Footer Links</option>
                </select>
              </FormField>
              <FormField label="Label" htmlFor="nav-lbl">
                <Input
                  id="nav-lbl"
                  value={navLabel}
                  onChange={(e) => setNavLabel(e.target.value)}
                  placeholder="e.g. Packages"
                />
              </FormField>
              <FormField label="Route / URL" htmlFor="nav-href">
                <Input
                  id="nav-href"
                  value={navHref}
                  onChange={(e) => setNavHref(e.target.value)}
                  placeholder="/consultancy/packages"
                />
              </FormField>
              <FormField label="Order" htmlFor="nav-ord">
                <Input
                  id="nav-ord"
                  type="number"
                  value={navSort}
                  onChange={(e) => setNavSort(e.target.value)}
                />
              </FormField>
              <div className="flex gap-2">
                <Button
                  variant="primary"
                  onClick={async () => {
                    await putCms(
                      {
                        entity: "navigation_item",
                        ...(navId ? { id: navId } : {}),
                        vertical: navVertical,
                        label: navLabel,
                        href: navHref,
                        sortOrder: Number(navSort) || 1,
                        isVisible: true,
                      },
                      navId
                        ? "Navigation item updated."
                        : "Navigation item created.",
                    );
                    setNavId(undefined);
                    setNavLabel("");
                    setNavHref("/");
                  }}
                >
                  {navId ? "Update" : "Add Link"}
                </Button>
                {navId ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setNavId(undefined);
                      setNavLabel("");
                    }}
                  >
                    Cancel
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Menu</TableHead>
                <TableHead>Label</TableHead>
                <TableHead>URL</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Visible</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(cms?.navigationItems ?? []).map((n) => (
                <TableRow key={n.id}>
                  <TableCell>
                    <Badge
                      variant={
                        n.vertical === "consultancy" ? "indigo" : "champagne"
                      }
                    >
                      {n.vertical}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-semibold">{n.label}</TableCell>
                  <TableCell className="font-mono text-xs">{n.href}</TableCell>
                  <TableCell>{n.sortOrder}</TableCell>
                  <TableCell>
                    <Badge variant={n.isVisible ? "success" : "locked"}>
                      {n.isVisible ? "Visible" : "Hidden"}
                    </Badge>
                  </TableCell>
                  <TableCell className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setNavId(n.id);
                        setNavVertical(n.vertical);
                        setNavLabel(n.label);
                        setNavHref(n.href);
                        setNavSort(String(n.sortOrder));
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        putCms(
                          {
                            entity: "navigation_item",
                            id: n.id,
                            vertical: n.vertical,
                            label: n.label,
                            href: n.href,
                            sortOrder: n.sortOrder,
                            isVisible: !n.isVisible,
                          },
                          "Link visibility toggled.",
                        )
                      }
                    >
                      {n.isVisible ? "Hide" : "Show"}
                    </Button>
                    <Button
                      variant="locked"
                      size="sm"
                      onClick={() =>
                        deleteCms("navigation_items", n.id, "Navigation link")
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

        <TabsContent value="pages" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Create or Update Dynamic Info Page</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <FormField
                  label="Slug (e.g. about, industries)"
                  htmlFor="pg-slug"
                >
                  <Input
                    id="pg-slug"
                    value={pageSlug}
                    onChange={(e) => setPageSlug(e.target.value)}
                  />
                </FormField>
                <FormField label="Page Title" htmlFor="pg-title">
                  <Input
                    id="pg-title"
                    value={pageTitle}
                    onChange={(e) => setPageTitle(e.target.value)}
                  />
                </FormField>
                <FormField label="Headline" htmlFor="pg-head">
                  <Input
                    id="pg-head"
                    value={pageHeadline}
                    onChange={(e) => setPageHeadline(e.target.value)}
                  />
                </FormField>
              </div>
              <FormField label="Page Body Copy" htmlFor="pg-body">
                <Textarea
                  id="pg-body"
                  rows={4}
                  value={pageBody}
                  onChange={(e) => setPageBody(e.target.value)}
                />
              </FormField>
              <label className="inline-flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={pagePublished}
                  onChange={(e) => setPagePublished(e.target.checked)}
                />
                Published publicly
              </label>
              <div>
                <Button
                  variant="primary"
                  onClick={() =>
                    putCms(
                      {
                        entity: "cms_page",
                        slug: pageSlug,
                        vertical: "main",
                        title: pageTitle,
                        contentJson: {
                          headline: pageHeadline,
                          body: pageBody,
                        },
                        isPublished: pagePublished,
                      },
                      `Saved page /${pageSlug}.`,
                    )
                  }
                >
                  <Save className="h-4 w-4" /> Save Page
                </Button>
              </div>
            </CardContent>
          </Card>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Slug</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(cms?.cmsPages ?? []).map((pg) => (
                <TableRow key={pg.id}>
                  <TableCell className="font-mono text-xs">
                    /{pg.slug}
                  </TableCell>
                  <TableCell className="font-semibold">{pg.title}</TableCell>
                  <TableCell>
                    <Badge variant={pg.isPublished ? "success" : "locked"}>
                      {pg.isPublished ? "Published" : "Draft"}
                    </Badge>
                  </TableCell>
                  <TableCell className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setPageSlug(pg.slug);
                        setPageTitle(pg.title);
                        setPageHeadline(
                          typeof pg.contentJson?.headline === "string"
                            ? pg.contentJson.headline
                            : "",
                        );
                        setPageBody(
                          typeof pg.contentJson?.body === "string"
                            ? pg.contentJson.body
                            : "",
                        );
                        setPagePublished(pg.isPublished);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="locked"
                      size="sm"
                      onClick={() => deleteCms("cms_pages", pg.id, "CMS Page")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="media" className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Add Gallery Photo (or Upload to R2)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  placeholder="Title (e.g. Palda Blending Line)"
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                />
                <Input
                  placeholder="Alt Text"
                  value={galAlt}
                  onChange={(e) => setGalAlt(e.target.value)}
                />
                <Input
                  placeholder="Image URL or /images/..."
                  value={galUrl}
                  onChange={(e) => setGalUrl(e.target.value)}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Input
                    className="w-40"
                    placeholder="Category"
                    value={galCat}
                    onChange={(e) => setGalCat(e.target.value)}
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-champagne cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    Upload to R2
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadPublicR2(f);
                      }}
                    />
                  </label>
                </div>
                <Button
                  variant="primary"
                  onClick={async () => {
                    await putCms(
                      {
                        entity: "gallery_item",
                        title: galTitle,
                        altText: galAlt || galTitle,
                        mediaUrl: galUrl,
                        category: galCat,
                        isVisible: true,
                      },
                      "Gallery item published.",
                    );
                    setGalTitle("");
                    setGalAlt("");
                    setGalUrl("");
                  }}
                >
                  <Plus className="h-4 w-4" /> Publish Photo
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Add Verified Partner Review</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  placeholder="Client Name"
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="Company Name"
                    value={revCompany}
                    onChange={(e) => setRevCompany(e.target.value)}
                  />
                  <Input
                    placeholder="City / Location"
                    value={revLocation}
                    onChange={(e) => setRevLocation(e.target.value)}
                  />
                </div>
                <Textarea
                  rows={3}
                  placeholder="Client review quote..."
                  value={revQuote}
                  onChange={(e) => setRevQuote(e.target.value)}
                />
                <Button
                  variant="primary"
                  onClick={async () => {
                    await putCms(
                      {
                        entity: "testimonial",
                        clientName: revName,
                        companyName: revCompany,
                        location: revLocation || null,
                        quote: revQuote,
                        rating: 5,
                        isVisible: true,
                      },
                      "Testimonial published.",
                    );
                    setRevName("");
                    setRevCompany("");
                    setRevLocation("");
                    setRevQuote("");
                  }}
                >
                  <Plus className="h-4 w-4" /> Publish Review
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function AdminProductsPage() {
  const [data, setData] = React.useState<{
    categories: Array<{ id: string; name: string; slug: string }>;
    products: Array<{
      id: string;
      categoryId: string;
      sku: string;
      name: string;
      slug: string;
      fragranceFamily: string;
      moq: string;
      priceInr: number | null;
      showPrice: boolean;
      isFeatured: boolean;
      imagesJson?: Array<{ url: string; alt: string }>;
      status: "draft" | "published" | "archived";
    }>;
  }>({ categories: [], products: [] });
  const [catName, setCatName] = React.useState("");
  const [catSlug, setCatSlug] = React.useState("");
  const [prodName, setProdName] = React.useState("");
  const [prodSlug, setProdSlug] = React.useState("");
  const [prodSku, setProdSku] = React.useState("");
  const [prodFamily, setProdFamily] = React.useState("Woody & Sandal");
  const [prodPrice, setProdPrice] = React.useState("1200");
  const [prodImg, setProdImg] = React.useState(
    "/images/products/woody-oudh.webp",
  );
  const [uploadingImg, setUploadingImg] = React.useState(false);
  const [imgStatus, setImgStatus] = React.useState<string | null>(null);
  const [imgDims, setImgDims] = React.useState<string | null>(null);
  const [catId, setCatId] = React.useState("");
  const [moq, setMoq] = React.useState("Minimum order quantity 5 Kg");

  async function uploadProductImage(file: File) {
    setUploadingImg(true);
    setImgStatus(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "public");
      const res = await apiFetch<{ publicUrl: string | null }>(
        "/api/admin/storage/upload",
        { method: "POST", body: fd },
      );
      if (res.data.publicUrl) {
        setProdImg(res.data.publicUrl);
        setImgStatus("Uploaded photo cleanly (1:1 & 4:5 supported).");
      }
    } catch (err) {
      setImgStatus(
        err instanceof Error ? err.message : "Product image upload failed.",
      );
    } finally {
      setUploadingImg(false);
    }
  }

  const load = React.useCallback(() => {
    apiFetch<typeof data>("/api/admin/products")
      .then((res) => {
        setData(res.data);
        if (!catId && res.data.categories[0])
          setCatId(res.data.categories[0].id);
      })
      .catch(() => {});
  }, [catId]);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-semibold">
          Products, Rate List &amp; Categories
        </h1>
        <Button asChild variant="outline" size="sm">
          <a href={`${getApiBaseUrl()}/api/admin/products?format=csv`}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Create or Update Category</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <FormField label="Name" htmlFor="ac-name">
              <Input
                id="ac-name"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
              />
            </FormField>
            <FormField label="Slug" htmlFor="ac-slug">
              <Input
                id="ac-slug"
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
              />
            </FormField>
            <Button
              variant="primary"
              onClick={async () => {
                await apiFetch("/api/admin/products", {
                  method: "POST",
                  body: JSON.stringify({
                    entity: "category",
                    name: catName,
                    slug: catSlug,
                  }),
                });
                load();
              }}
            >
              Save Category
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Create or Update Rate-Listed Product</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <select
              value={catId}
              onChange={(e) => setCatId(e.target.value)}
              className="flex h-10 w-full rounded border border-border-strong bg-surface px-3 text-sm"
            >
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="Product Name"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
              />
              <Input
                placeholder="SKU (upsert key)"
                value={prodSku}
                onChange={(e) => setProdSku(e.target.value)}
              />
              <Input
                placeholder="Slug"
                value={prodSlug}
                onChange={(e) => setProdSlug(e.target.value)}
              />
              <Input
                placeholder="Fragrance Family"
                value={prodFamily}
                onChange={(e) => setProdFamily(e.target.value)}
              />
              <Input
                placeholder="Excl. GST Rate (INR/Kg)"
                type="number"
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
              />
              <Input
                placeholder="MOQ"
                value={moq}
                onChange={(e) => setMoq(e.target.value)}
              />
            </div>
            <div className="rounded-lg border border-border-subtle bg-champagne-soft/35 p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-charcoal">
                    Product Photo (1:1 Square or 4:5 Portrait Supported)
                  </p>
                  <p className="text-[11px] text-muted">
                    JPG, PNG, WebP or AVIF up to 10 MB — zero forced cropping.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 rounded border border-champagne bg-surface px-3 py-1.5 text-xs font-semibold text-champagne hover:bg-champagne-soft cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingImg ? "Uploading..." : "Upload Image"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploadingImg}
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadProductImage(f);
                    }}
                  />
                </label>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded border border-border-subtle bg-[#FAF6EF] p-1">
                  {prodImg ? (
                    <img
                      src={prodImg}
                      alt={prodName || "Preview"}
                      className="h-full w-full object-contain"
                      onLoad={(e) => {
                        const img = e.currentTarget;
                        if (img.naturalWidth && img.naturalHeight) {
                          const r = img.naturalWidth / img.naturalHeight;
                          const label =
                            Math.abs(r - 1) < 0.06
                              ? "1:1 Square"
                              : Math.abs(r - 0.8) < 0.06
                                ? "4:5 Portrait"
                                : `${img.naturalWidth}x${img.naturalHeight}`;
                          setImgDims(
                            `${img.naturalWidth}×${img.naturalHeight} (${label})`,
                          );
                        }
                      }}
                    />
                  ) : null}
                </div>
                <div className="flex-1 space-y-1">
                  <Input
                    placeholder="Photo URL (/images/products/woody-oudh.webp)"
                    value={prodImg}
                    onChange={(e) => {
                      setProdImg(e.target.value);
                      setImgDims(null);
                    }}
                  />
                  {imgDims ? (
                    <p className="font-mono text-[11px] text-muted">
                      Detected frame: {imgDims}
                    </p>
                  ) : null}
                  {imgStatus ? (
                    <p className="text-[11px] font-medium text-success">
                      {imgStatus}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
            <Button
              variant="primary"
              onClick={async () => {
                const excl = Number(prodPrice) || 0;
                const incl = Math.round(excl * 1.18);
                await apiFetch("/api/admin/products", {
                  method: "POST",
                  body: JSON.stringify({
                    entity: "product",
                    categoryId: catId,
                    name: prodName,
                    slug: prodSlug,
                    sku: prodSku,
                    fragranceFamily: prodFamily,
                    moq,
                    priceInr: excl,
                    showPrice: excl > 0,
                    specificationsJson: {
                      priceExclGst: excl,
                      priceInclGst: incl,
                      gstPercent: "18%",
                    },
                    imagesJson: prodImg
                      ? [{ url: prodImg, alt: prodName }]
                      : [],
                    status: "published",
                  }),
                });
                load();
              }}
            >
              Save &amp; Publish Formulation
            </Button>
          </CardContent>
        </Card>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>SKU</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Rate (Excl. GST)</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.products.map((p) => {
            const thumb = p.imagesJson?.[0]?.url;
            return (
              <TableRow key={p.id}>
                <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                <TableCell className="font-semibold">
                  <div className="flex items-center gap-2.5">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={p.name}
                        className="h-9 w-9 shrink-0 rounded border border-border-subtle bg-[#FAF6EF] p-0.5 object-contain"
                      />
                    ) : null}
                    <span>{p.name}</span>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {p.priceInr !== null ? `₹${p.priceInr}` : p.moq}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={p.status === "published" ? "success" : "locked"}
                  >
                    {p.status}
                  </Badge>
                </TableCell>
                <TableCell className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCatId(p.categoryId);
                      setProdName(p.name);
                      setProdSku(p.sku);
                      setProdSlug(p.slug);
                      setProdFamily(p.fragranceFamily);
                      setMoq(p.moq);
                      setProdPrice(
                        p.priceInr !== null ? String(p.priceInr) : "",
                      );
                      setProdImg(
                        p.imagesJson?.[0]?.url ??
                          "/images/products/woody-oudh.webp",
                      );
                      setImgStatus(null);
                    }}
                  >
                    Edit
                  </Button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(
                        `/api/admin/products?entity=product&id=${p.id}`,
                        { method: "DELETE" },
                      );
                      load();
                    }}
                    className="text-muted hover:text-locked cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

export function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = React.useState<
    Array<{
      id: string;
      name: string;
      companyName: string;
      phone: string;
      email: string;
      status: string;
    }>
  >([]);

  const load = React.useCallback(() => {
    apiFetch<{ enquiries: typeof enquiries }>("/api/admin/enquiries")
      .then((res) => setEnquiries(res.data.enquiries))
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl font-semibold">B2B Enquiry CRM</h1>
        <Button asChild variant="outline" size="sm">
          <a href={`${getApiBaseUrl()}/api/admin/enquiries?format=csv`}>
            <Download className="h-3.5 w-3.5" /> Export Leads CSV
          </a>
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Company</TableHead>
            <TableHead>Contact</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {enquiries.map((e) => (
            <TableRow key={e.id}>
              <TableCell>
                <p className="font-semibold">{e.companyName}</p>
                <p className="text-xs text-muted">{e.name}</p>
              </TableCell>
              <TableCell className="font-mono text-xs">
                {e.phone} / {e.email}
              </TableCell>
              <TableCell>
                <select
                  value={e.status}
                  onChange={async (ev) => {
                    await apiFetch("/api/admin/enquiries", {
                      method: "PATCH",
                      body: JSON.stringify({
                        id: e.id,
                        status: ev.target.value,
                      }),
                    });
                    load();
                  }}
                  className="rounded border border-border-strong px-2 py-1 text-xs"
                >
                  <option value="new">new</option>
                  <option value="contacted">contacted</option>
                  <option value="quoted">quoted</option>
                  <option value="won">won</option>
                  <option value="lost">lost</option>
                </select>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

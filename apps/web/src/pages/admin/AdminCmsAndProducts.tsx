import * as React from "react";
import { ArrowDown, ArrowUp, Download, Save, Trash2 } from "lucide-react";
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

export function AdminCmsPage() {
  const [cms, setCms] = React.useState<{
    homepageSections: Array<{
      id: string;
      sectionKey: string;
      title: string;
      contentJson: Record<string, unknown>;
      sortOrder: number;
      isVisible: boolean;
    }>;
    siteSettings: Array<{ key: string; valueJson: Record<string, unknown> }>;
  } | null>(null);
  const [identityText, setIdentityText] = React.useState("{}");
  const [msg, setMsg] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    apiFetch<NonNullable<typeof cms>>("/api/admin/cms")
      .then((res) => {
        setCms(res.data);
        const idSetting = res.data.siteSettings.find(
          (s) => s.key === "company_identity",
        );
        setIdentityText(JSON.stringify(idSetting?.valueJson ?? {}, null, 2));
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

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">Website CMS Manager</h1>
      {msg ? (
        <div className="rounded bg-success-soft px-4 py-2 text-xs text-success">
          {msg}
        </div>
      ) : null}
      <Tabs defaultValue="sections">
        <TabsList>
          <TabsTrigger value="sections">Homepage Sections</TabsTrigger>
          <TabsTrigger value="settings">Site Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="sections" className="space-y-4">
          {(cms?.homepageSections ?? []).map((s, idx) => (
            <Card key={s.id}>
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Badge variant="champagne">{s.sectionKey}</Badge>
                  <span className="font-semibold text-sm">{s.title}</span>
                  <Badge variant={s.isVisible ? "success" : "locked"}>
                    {s.isVisible ? "Visible" : "Hidden"}
                  </Badge>
                </div>
                <div className="flex gap-1.5">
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
                        "Visibility toggled.",
                      )
                    }
                  >
                    {s.isVisible ? "Hide" : "Show"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Company Identity &amp; Contact Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                rows={12}
                className="font-mono text-xs"
                value={identityText}
                onChange={(e) => setIdentityText(e.target.value)}
              />
              <Button
                variant="primary"
                onClick={() =>
                  putCms(
                    {
                      entity: "site_setting",
                      key: "company_identity",
                      groupName: "company",
                      valueJson: JSON.parse(identityText),
                    },
                    "Site settings saved.",
                  )
                }
              >
                <Save className="h-4 w-4" /> Save Settings
              </Button>
            </CardContent>
          </Card>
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
      sku: string;
      name: string;
      moq: string;
      status: string;
    }>;
  }>({ categories: [], products: [] });
  const [catName, setCatName] = React.useState("");
  const [catSlug, setCatSlug] = React.useState("");
  const [prodName, setProdName] = React.useState("");
  const [prodSlug, setProdSlug] = React.useState("");
  const [prodSku, setProdSku] = React.useState("");
  const [catId, setCatId] = React.useState("");
  const [moq, setMoq] = React.useState("25 kg");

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
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl font-semibold">
          Products &amp; Categories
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
            <CardTitle>Add Category</CardTitle>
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
            <CardTitle>Add Product Formulation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <select
              value={catId}
              onChange={(e) => setCatId(e.target.value)}
              className="flex h-10 w-full rounded border border-border-strong px-3 text-sm"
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
                placeholder="SKU"
                value={prodSku}
                onChange={(e) => setProdSku(e.target.value)}
              />
              <Input
                placeholder="Slug"
                value={prodSlug}
                onChange={(e) => setProdSlug(e.target.value)}
              />
              <Input
                placeholder="MOQ"
                value={moq}
                onChange={(e) => setMoq(e.target.value)}
              />
            </div>
            <Button
              variant="primary"
              onClick={async () => {
                await apiFetch("/api/admin/products", {
                  method: "POST",
                  body: JSON.stringify({
                    entity: "product",
                    categoryId: catId,
                    name: prodName,
                    slug: prodSlug,
                    sku: prodSku,
                    moq,
                    status: "published",
                  }),
                });
                load();
              }}
            >
              Publish Product
            </Button>
          </CardContent>
        </Card>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>SKU</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>MOQ</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Delete</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.products.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="font-mono text-xs">{p.sku}</TableCell>
              <TableCell className="font-semibold">{p.name}</TableCell>
              <TableCell>{p.moq}</TableCell>
              <TableCell>
                <Badge variant="success">{p.status}</Badge>
              </TableCell>
              <TableCell>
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
          ))}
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

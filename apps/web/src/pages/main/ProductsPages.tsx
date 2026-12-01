import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  LayoutGrid,
  ListChecks,
  MessageCircle,
  PackagePlus,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  buildWhatsAppLink,
  type CategoryDto,
  type CompanyIdentitySettings,
  type ProductDto,
} from "@devashish/shared";
import { BankDetailsCard } from "@/components/main/bank-details-card";
import { ProductB2BCard } from "@/components/main/product-card";
import {
  Badge,
  Button,
  CardSkeletonGrid,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { apiFetch } from "@/lib/api";
import { useQuoteBasket } from "@/lib/quote-basket";

interface ProductsApiPayload {
  items: ProductDto[];
  categories: CategoryDto[];
  facets: { families: string[]; industries: string[] };
}

interface ProductsApiMeta {
  configured: boolean;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function ProductsPage() {
  const { addItem } = useQuoteBasket();
  const [searchParams, setSearchParams] = useSearchParams();
  const [queryInput, setQueryInput] = React.useState(
    searchParams.get("q") ?? "",
  );
  const viewMode =
    searchParams.get("view") === "ratelist" ? "ratelist" : "grid";
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [identity, setIdentity] = React.useState<CompanyIdentitySettings>({});
  const [payload, setPayload] = React.useState<ProductsApiPayload>({
    items: [],
    categories: [],
    facets: { families: [], industries: [] },
  });
  const [meta, setMeta] = React.useState<ProductsApiMeta>({
    configured: false,
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });

  const loadProducts = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const apiParams = new URLSearchParams(searchParams);
      apiParams.delete("view");
      if (viewMode === "ratelist" && !apiParams.has("limit")) {
        apiParams.set("limit", "120");
      }
      const qs = apiParams.toString();
      const [res, shellRes] = await Promise.all([
        apiFetch<ProductsApiPayload, ProductsApiMeta>(
          qs ? `/api/products?${qs}` : "/api/products",
        ),
        apiFetch<{ identity: CompanyIdentitySettings }>("/api/cms/shell"),
      ]);
      setPayload(res.data);
      setIdentity(shellRes.data.identity);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products.");
    } finally {
      setLoading(false);
    }
  }, [searchParams, viewMode]);

  React.useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setSearchParams(next);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <header className="flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-champagne">
            Official Fragrance Rate List &amp; Catalogue
          </p>
          <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
            Fragrance Formulations &amp; Bulk Compounds
          </h1>
          <p className="text-xs text-muted">
            Showing wholesale per-Kg rates excluding &amp; including 18% GST •{" "}
            {meta.total} formulations listed • MOQ 5 Kg
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-border-strong bg-surface p-1 gap-1 self-start">
          <Button
            variant={viewMode === "grid" ? "primary" : "ghost"}
            size="sm"
            onClick={() => updateParam("view", "")}
          >
            <LayoutGrid className="h-4 w-4" />
            Product Cards
          </Button>
          <Button
            variant={viewMode === "ratelist" ? "primary" : "ghost"}
            size="sm"
            onClick={() => updateParam("view", "ratelist")}
          >
            <ListChecks className="h-4 w-4" />
            Official Rate List
          </Button>
        </div>
      </header>

      <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParam("q", queryInput.trim());
          }}
          className="flex flex-col gap-3 md:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search fragrance name, SKU, or notes..."
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="primary">
            Search Catalogue
          </Button>
        </form>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={searchParams.get("category") ?? ""}
            onChange={(e) => updateParam("category", e.target.value)}
            className="flex h-10 rounded-md border border-border-strong bg-surface px-3 text-sm"
          >
            <option value="">All Categories</option>
            {payload.categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={searchParams.get("family") ?? ""}
            onChange={(e) => updateParam("family", e.target.value)}
            className="flex h-10 rounded-md border border-border-strong bg-surface px-3 text-sm"
          >
            <option value="">All Fragrance Families</option>
            {payload.facets.families.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <select
            value={searchParams.get("industry") ?? ""}
            onChange={(e) => updateParam("industry", e.target.value)}
            className="flex h-10 rounded-md border border-border-strong bg-surface px-3 text-sm"
          >
            <option value="">All Industries</option>
            {payload.facets.industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          <select
            value={searchParams.get("sort") ?? "featured"}
            onChange={(e) => updateParam("sort", e.target.value)}
            className="flex h-10 rounded-md border border-border-strong bg-surface px-3 text-sm"
          >
            <option value="featured">Featured First</option>
            <option value="name_asc">Name (A–Z)</option>
            <option value="name_desc">Name (Z–A)</option>
            <option value="price_asc">Rate: Low to High</option>
            <option value="price_desc">Rate: High to Low</option>
            <option value="newest">Newest Formulations</option>
          </select>
        </div>

        {searchParams.toString() ? (
          <button
            type="button"
            onClick={() => {
              setQueryInput("");
              setSearchParams({});
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-champagne hover:underline cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset Filters
          </button>
        ) : null}
      </div>

      {loading ? (
        <CardSkeletonGrid count={4} />
      ) : error ? (
        <ErrorState
          title="Unable to load products"
          description={error}
          onRetry={loadProducts}
        />
      ) : !meta.configured ? (
        <EmptyState
          title="Product Catalogue awaits Neon PostgreSQL connection"
          description="Configure Neon DATABASE_URL and publish formulations in /admin/products."
        />
      ) : payload.items.length === 0 ? (
        <EmptyState
          title="No formulations match your filters"
          description="Try adjusting your search or clearing active filters."
        />
      ) : (
        <>
          {viewMode === "ratelist" ? (
            <div className="rounded-lg border border-border-subtle bg-surface overflow-hidden shadow-2xs">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fragrance</TableHead>
                    <TableHead>Group / Family</TableHead>
                    <TableHead className="text-right">Excl. GST / Kg</TableHead>
                    <TableHead className="text-right">Incl. 18% GST</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payload.items.map((p) => {
                    const specs = (p.specificationsJson ?? {}) as Record<
                      string,
                      unknown
                    >;
                    const excl =
                      typeof specs.priceExclGst === "number"
                        ? specs.priceExclGst
                        : p.priceInr;
                    const incl =
                      typeof specs.priceInclGst === "number"
                        ? specs.priceInclGst
                        : excl !== null
                          ? Math.round(Number(excl) * 1.18)
                          : null;
                    const group =
                      typeof specs.rateListCategory === "string"
                        ? specs.rateListCategory
                        : "Perfume";
                    const img = p.imagesJson?.[0];
                    return (
                      <TableRow key={p.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {img?.url ? (
                              <img
                                src={img.url}
                                alt={img.alt || p.name}
                                loading="lazy"
                                decoding="async"
                                className="h-10 w-12 rounded border border-border-subtle object-cover shrink-0"
                              />
                            ) : null}
                            <div>
                              <Link
                                to={`/products/${p.slug}`}
                                className="font-semibold text-charcoal hover:text-champagne transition-colors"
                              >
                                {p.name}
                              </Link>
                              <p className="font-mono text-[11px] text-muted">
                                {p.sku}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1.5">
                            <Badge
                              variant={
                                group === "Attar Special"
                                  ? "indigo"
                                  : "champagne"
                              }
                            >
                              {group}
                            </Badge>
                            <Badge variant="outline">{p.fragranceFamily}</Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold text-charcoal">
                          {excl !== null
                            ? `₹${Number(excl).toLocaleString("en-IN")}.00`
                            : "Quote"}
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold text-champagne">
                          {incl !== null
                            ? `₹${Number(incl).toLocaleString("en-IN")}.00`
                            : "Quote"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              addItem({
                                productId: p.id,
                                slug: p.slug,
                                name: p.name,
                                sku: p.sku,
                                moq: p.moq,
                                packaging: p.packagingSizes?.[0],
                                imageUrl: img?.url ?? null,
                              })
                            }
                          >
                            <PackagePlus className="h-3.5 w-3.5" />+ Quote
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {payload.items.map((p) => (
                <ProductB2BCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {meta.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={meta.page <= 1}
                onClick={() => updateParam("page", String(meta.page - 1))}
              >
                Previous
              </Button>
              <Badge variant="default">
                Page {meta.page} of {meta.totalPages}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                disabled={meta.page >= meta.totalPages}
                onClick={() => updateParam("page", String(meta.page + 1))}
              >
                Next
              </Button>
            </div>
          ) : null}

          <section className="pt-6 space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-charcoal">
              Official HDFC Bank Account &amp; Order Terms
            </h2>
            <BankDetailsCard identity={identity} />
          </section>
        </>
      )}
    </main>
  );
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addItem } = useQuoteBasket();
  const [product, setProduct] = React.useState<ProductDto | null>(null);
  const [category, setCategory] = React.useState<CategoryDto | null>(null);
  const [identity, setIdentity] = React.useState<CompanyIdentitySettings>({});
  const [quantity, setQuantity] = React.useState("25 kg");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!slug) return;
    setLoading(true);
    Promise.all([
      apiFetch<{
        configured: boolean;
        product: ProductDto | null;
        category: CategoryDto | null;
      }>(`/api/products/${encodeURIComponent(slug)}`),
      apiFetch<{ identity: CompanyIdentitySettings }>("/api/cms/shell"),
    ])
      .then(([prodRes, shellRes]) => {
        setProduct(prodRes.data.product);
        setCategory(prodRes.data.category);
        setIdentity(shellRes.data.identity);
        if (prodRes.data.product?.moq) {
          setQuantity(prodRes.data.product.moq);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Product not found.");
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <CardSkeletonGrid count={2} />
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Formulation not found"
          description={
            error ?? "The requested product is unavailable or unpublished."
          }
          action={
            <Button asChild variant="primary" size="sm">
              <Link to="/products">Back to Catalogue</Link>
            </Button>
          }
        />
      </main>
    );
  }

  const images = Array.isArray(product.imagesJson) ? product.imagesJson : [];
  const packagingOptions = Array.isArray(product.packagingSizes)
    ? product.packagingSizes
    : [];
  const specs = Object.entries(product.specificationsJson ?? {});
  const waUrl = buildWhatsAppLink(identity.whatsapp, {
    product: {
      name: product.name,
      sku: product.sku,
      moq: product.moq,
      quantity,
    },
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-champagne hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalogue
      </Link>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="aspect-[4/5] max-h-[540px] w-full overflow-hidden rounded-xl border border-border-subtle bg-[#FAF6EF] p-3 flex items-center justify-center">
          {images[0]?.url ? (
            <img
              src={images[0].url}
              alt={images[0].alt || product.name}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="text-xs uppercase tracking-widest text-champagne">
              {product.fragranceFamily || "Industrial Formulation"}
            </span>
          )}
        </div>

        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {category ? (
              <Badge variant="champagne">{category.name}</Badge>
            ) : null}
            {product.fragranceFamily ? (
              <Badge variant="default">{product.fragranceFamily}</Badge>
            ) : null}
            <span className="font-mono text-xs text-muted">
              SKU: {product.sku}
            </span>
          </div>

          <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
            {product.name}
          </h1>

          {product.shortDescription ? (
            <p className="text-muted">{product.shortDescription}</p>
          ) : null}

          {product.showPrice && product.priceInr !== null ? (
            <div className="rounded-lg border border-border-subtle bg-champagne-soft/45 p-4 flex flex-wrap gap-6">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted">
                  Price Excluding GST (/ Kg)
                </p>
                <p className="font-mono text-2xl font-bold text-charcoal">
                  ₹{Number(product.priceInr).toLocaleString("en-IN")}.00
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted">
                  Price Including 18% GST (/ Kg)
                </p>
                <p className="font-mono text-2xl font-bold text-champagne">
                  ₹
                  {Number(
                    typeof product.specificationsJson?.priceInclGst === "number"
                      ? product.specificationsJson.priceInclGst
                      : Math.round(Number(product.priceInr) * 1.18),
                  ).toLocaleString("en-IN")}
                  .00
                </p>
              </div>
            </div>
          ) : null}

          <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
            <FormField label="Estimated Order Quantity" htmlFor="p-detail-qty">
              <Input
                id="p-detail-qty"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </FormField>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="primary"
                size="lg"
                onClick={() =>
                  addItem({
                    productId: product.id,
                    slug: product.slug,
                    name: product.name,
                    sku: product.sku,
                    moq: product.moq,
                    packaging: packagingOptions[0],
                    quantity,
                  })
                }
              >
                <PackagePlus className="h-4 w-4" />
                Add to Quote Basket
              </Button>
              {waUrl ? (
                <Button asChild variant="outline" size="lg">
                  <a href={waUrl} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp Enquiry
                  </a>
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Specification</TableHead>
            <TableHead>Detail</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {product.moq ? (
            <TableRow>
              <TableCell className="font-medium">MOQ</TableCell>
              <TableCell>{product.moq}</TableCell>
            </TableRow>
          ) : null}
          {packagingOptions.length > 0 ? (
            <TableRow>
              <TableCell className="font-medium">Packaging</TableCell>
              <TableCell>{packagingOptions.join(", ")}</TableCell>
            </TableRow>
          ) : null}
          {specs.map(([k, v]) => (
            <TableRow key={k}>
              <TableCell className="font-medium">{k}</TableCell>
              <TableCell>{String(v ?? "")}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <BankDetailsCard identity={identity} />
    </main>
  );
}

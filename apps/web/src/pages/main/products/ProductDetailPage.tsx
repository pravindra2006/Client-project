import * as React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MessageCircle, PackagePlus } from "lucide-react";
import { buildWhatsAppLink } from "@devashish/shared";
import { fetchProductBySlug } from "@/api/products";
import { BankDetailsCard } from "@/components/main";
import {
  Badge,
  Button,
  EmptyState,
  FormField,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { useMainShellContext, useQuoteBasket } from "@/lib/state";
import { computeGstPrices, formatInr, useDocumentTitle } from "@/lib/utils";

/** Price fields are shown in the price panel (and only when showPrice is on). */
const PRICE_SPEC_KEYS = new Set(["priceExclGst", "priceInclGst", "gstPercent"]);

const SPEC_LABELS: Record<string, string> = {
  rateListCategory: "Rate List Category",
  paymentTerms: "Payment Terms",
  flashPoint: "Flash Point",
  solubility: "Solubility",
  dosage: "Recommended Dosage",
  shelfLife: "Shelf Life",
};

/** "rateListCategory" / "shelf_life" → "Rate List Category" / "Shelf Life". */
function specLabel(key: string): string {
  if (SPEC_LABELS[key]) return SPEC_LABELS[key];
  return key
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatSpecValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(String).join(", ");
  if (typeof value === "object") return "";
  return String(value);
}

function ProductDetailSkeleton() {
  // Mirrors the loaded layout so content does not jump when data arrives.
  return (
    <main className="section-container py-10 space-y-10" aria-busy="true">
      <div className="h-5 w-36 rounded bg-frame animate-pulse" />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="aspect-[4/5] max-h-[540px] w-full rounded-xl border border-border-subtle bg-frame animate-pulse" />
        <div className="space-y-5">
          <div className="h-6 w-2/3 rounded bg-frame animate-pulse" />
          <div className="h-10 w-1/2 rounded bg-frame animate-pulse" />
          <div className="h-16 w-full rounded bg-frame animate-pulse" />
          <div className="h-24 w-full rounded-lg bg-frame animate-pulse" />
          <div className="h-40 w-full rounded-lg bg-frame animate-pulse" />
        </div>
      </div>
    </main>
  );
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const shell = useMainShellContext();
  const { addItem } = useQuoteBasket();
  const [quantity, setQuantity] = React.useState("25 kg");

  const { data, loading, error } = useAsyncData(
    () => fetchProductBySlug(slug ?? ""),
    [slug],
  );

  const product = data?.product ?? null;
  const category = data?.category ?? null;
  useDocumentTitle(
    product
      ? `${product.name} (${product.sku}) | Devashish Perfumery House`
      : null,
  );

  React.useEffect(() => {
    if (product?.moq) {
      setQuantity(product.moq);
    }
  }, [product?.moq]);

  if (loading) {
    return <ProductDetailSkeleton />;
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
  const specs = Object.entries(product.specificationsJson ?? {})
    .filter(([key]) => !PRICE_SPEC_KEYS.has(key))
    .map(([key, value]) => [specLabel(key), formatSpecValue(value)] as const)
    .filter(([, value]) => value.trim().length > 0);
  const computed = computeGstPrices(product.priceInr);
  const inclGst =
    typeof product.specificationsJson?.priceInclGst === "number"
      ? product.specificationsJson.priceInclGst
      : (computed?.inclGst ?? null);
  const waUrl = buildWhatsAppLink(shell?.identity?.whatsapp, {
    product: {
      name: product.name,
      sku: product.sku,
      moq: product.moq,
      quantity,
    },
  });

  return (
    <main className="section-container py-10 space-y-10">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-champagne hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Catalogue
      </Link>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="aspect-[4/5] max-h-[540px] w-full overflow-hidden rounded-xl border border-border-subtle bg-frame p-3 flex items-center justify-center">
          {images[0]?.url ? (
            <img
              src={images[0].url}
              alt={images[0].alt || product.name}
              width={800}
              height={1000}
              fetchPriority="high"
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="text-xs uppercase tracking-wide text-champagne">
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

          <h1 className="text-3xl font-semibold sm:text-4xl">{product.name}</h1>

          {product.shortDescription ? (
            <p className="text-muted">{product.shortDescription}</p>
          ) : null}

          {product.showPrice && product.priceInr !== null ? (
            <div className="rounded-lg border border-border-subtle bg-champagne-soft/45 p-4 flex flex-wrap gap-6">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted">
                  Price Excluding GST (/ Kg)
                </p>
                <p className="tabular-nums text-2xl font-bold text-charcoal">
                  {formatInr(product.priceInr)}.00
                </p>
              </div>
              {inclGst !== null ? (
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted">
                    Price Including 18% GST (/ Kg)
                  </p>
                  <p className="tabular-nums text-2xl font-bold text-champagne">
                    {formatInr(inclGst)}.00
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="surface-card p-5 space-y-4">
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
                    imageUrl: images[0]?.url ?? null,
                  })
                }
              >
                <PackagePlus className="h-4 w-4" aria-hidden="true" />
                Add to Quote Basket
              </Button>
              {waUrl ? (
                <Button asChild variant="outline" size="lg">
                  <a href={waUrl} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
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
              <TableCell>{v}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <BankDetailsCard identity={shell?.identity} />
    </main>
  );
}

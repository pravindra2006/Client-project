import * as React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MessageCircle, PackagePlus } from "lucide-react";
import { buildWhatsAppLink } from "@devashish/shared";
import { fetchProductBySlug } from "@/api/products";
import { BankDetailsCard } from "@/components/main";
import {
  Badge,
  Button,
  CardSkeletonGrid,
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
import { computeGstPrices, formatInr } from "@/lib/utils";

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

  React.useEffect(() => {
    if (product?.moq) {
      setQuantity(product.moq);
    }
  }, [product?.moq]);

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
                <p className="text-xs uppercase tracking-wider text-muted">
                  Price Excluding GST (/ Kg)
                </p>
                <p className="font-mono text-2xl font-bold text-charcoal">
                  {formatInr(product.priceInr)}.00
                </p>
              </div>
              {inclGst !== null ? (
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted">
                    Price Including 18% GST (/ Kg)
                  </p>
                  <p className="font-mono text-2xl font-bold text-champagne">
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
              <TableCell>{String(v ?? "")}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <BankDetailsCard identity={shell?.identity} />
    </main>
  );
}

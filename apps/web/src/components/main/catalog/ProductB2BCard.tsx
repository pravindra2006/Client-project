import { Link } from "react-router-dom";
import { PackagePlus } from "lucide-react";
import type { ProductDto } from "@devashish/shared";
import { Button, Card, CardContent, CardFooter } from "@/components/ui";
import { useQuoteBasket } from "@/lib/state";
import { computeGstPrices, formatInr } from "@/lib/utils";

export function ProductB2BCard({ product }: { product: ProductDto }) {
  const { addItem } = useQuoteBasket();
  const images = Array.isArray(product.imagesJson) ? product.imagesJson : [];
  const firstImage = images[0];
  const packaging = Array.isArray(product.packagingSizes)
    ? product.packagingSizes.join(" / ")
    : "";

  const specs = (product.specificationsJson ?? {}) as Record<string, unknown>;
  const computed = computeGstPrices(product.priceInr);
  const exclGst =
    typeof specs.priceExclGst === "number"
      ? specs.priceExclGst
      : (computed?.exclGst ?? null);
  const inclGst =
    typeof specs.priceInclGst === "number"
      ? specs.priceInclGst
      : exclGst !== null
        ? (computeGstPrices(exclGst)?.inclGst ?? null)
        : null;

  return (
    <Card className="group card-hover-lift flex flex-col overflow-hidden">
      <Link
        to={`/products/${product.slug}`}
        className="flex aspect-square w-full items-center justify-center bg-frame p-1.5 sm:p-2 overflow-hidden"
      >
        {firstImage?.url ? (
          <img
            src={firstImage.url}
            alt={firstImage.alt || product.name}
            loading="lazy"
            decoding="async"
            width={400}
            height={400}
            className="h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-103"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-champagne">
            {product.fragranceFamily || "B2B Fragrance"}
          </div>
        )}
      </Link>

      <CardContent className="flex-1 p-3 sm:p-5 space-y-1.5 sm:space-y-2.5">
        <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-champagne line-clamp-1">
          {product.fragranceFamily}
        </p>

        <Link
          to={`/products/${product.slug}`}
          className="block font-serif text-base leading-snug sm:text-xl font-semibold text-charcoal transition-colors group-hover:text-champagne break-words"
        >
          {product.name}
        </Link>

        {product.showPrice && exclGst !== null ? (
          <div className="pt-1 flex flex-col gap-0.5 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-2 border-t border-border-subtle">
            <div>
              <span className="font-mono text-base sm:text-lg font-bold text-charcoal">
                {formatInr(exclGst)}
              </span>
              <span className="text-xs text-muted"> / Kg</span>
            </div>
            {inclGst !== null ? (
              <span className="font-mono text-[11px] sm:text-xs text-muted">
                {formatInr(inclGst)} incl. GST
              </span>
            ) : null}
          </div>
        ) : (
          <p className="text-xs text-muted">{product.moq}</p>
        )}
      </CardContent>

      <CardFooter className="p-3 pt-0 sm:p-5 sm:pt-0">
        <Button
          variant="primary"
          size="sm"
          className="w-full min-h-10 px-2 text-xs sm:text-sm"
          onClick={() =>
            addItem({
              productId: product.id,
              slug: product.slug,
              name: product.name,
              sku: product.sku,
              moq: product.moq,
              packaging,
              imageUrl: firstImage?.url ?? null,
            })
          }
        >
          <PackagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sm:hidden">Add</span>
          <span className="hidden sm:inline">Add to Quote</span>
        </Button>
      </CardFooter>
    </Card>
  );
}

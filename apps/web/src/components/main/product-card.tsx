import { Link } from "react-router-dom";
import { PackagePlus } from "lucide-react";
import type { ProductDto } from "@devashish/shared";
import { Badge, Button, Card, CardContent, CardFooter } from "@/components/ui";
import { useQuoteBasket } from "@/lib/quote-basket";

export function ProductB2BCard({ product }: { product: ProductDto }) {
  const { addItem } = useQuoteBasket();
  const images = Array.isArray(product.imagesJson) ? product.imagesJson : [];
  const firstImage = images[0];
  const packaging = Array.isArray(product.packagingSizes)
    ? product.packagingSizes.join(" / ")
    : "";

  return (
    <Card className="flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <Link
        to={`/products/${product.slug}`}
        className="block aspect-[4/3] w-full bg-champagne-soft overflow-hidden"
      >
        {firstImage?.url ? (
          <img
            src={firstImage.url}
            alt={firstImage.alt || product.name}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-champagne">
            {product.fragranceFamily || "B2B Formulation"}
          </div>
        )}
      </Link>

      <CardContent className="flex-1 p-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {product.fragranceFamily ? (
            <Badge variant="default">{product.fragranceFamily}</Badge>
          ) : null}
          <span className="font-mono text-[11px] text-muted">
            {product.sku}
          </span>
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="block font-serif text-lg font-semibold text-charcoal hover:text-champagne"
        >
          {product.name}
        </Link>

        <div className="space-y-1 text-xs text-muted">
          {product.moq ? (
            <p>
              <strong className="text-charcoal">MOQ:</strong> {product.moq}
            </p>
          ) : null}
          {packaging ? (
            <p>
              <strong className="text-charcoal">Packaging:</strong> {packaging}
            </p>
          ) : null}
          {product.showPrice && product.priceInr !== null ? (
            <p className="font-mono text-sm font-semibold text-champagne pt-1">
              ₹{Number(product.priceInr).toLocaleString("en-IN")}
            </p>
          ) : null}
        </div>
      </CardContent>

      <CardFooter className="p-5 pt-0">
        <Button
          variant="primary"
          size="sm"
          className="w-full"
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
          <PackagePlus className="h-4 w-4" aria-hidden="true" />
          Add to Quote
        </Button>
      </CardFooter>
    </Card>
  );
}

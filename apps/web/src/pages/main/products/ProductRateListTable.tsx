import { Link } from "react-router-dom";
import { PackagePlus } from "lucide-react";
import type { ProductDto } from "@devashish/shared";
import {
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { useQuoteBasket } from "@/lib/state";
import { computeGstPrices, formatInr } from "@/lib/utils";

export function ProductRateListTable({ items }: { items: ProductDto[] }) {
  const { addItem } = useQuoteBasket();

  return (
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
          {items.map((p) => {
            const specs = (p.specificationsJson ?? {}) as Record<
              string,
              unknown
            >;
            const computed = computeGstPrices(p.priceInr);
            const excl =
              typeof specs.priceExclGst === "number"
                ? specs.priceExclGst
                : (computed?.exclGst ?? null);
            const incl =
              typeof specs.priceInclGst === "number"
                ? specs.priceInclGst
                : excl !== null
                  ? (computeGstPrices(excl)?.inclGst ?? null)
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
                        className="h-10 w-12 rounded border border-border-subtle bg-frame object-cover shrink-0"
                      />
                    ) : null}
                    <div>
                      <Link
                        to={`/products/${p.slug}`}
                        className="font-semibold text-charcoal hover:text-champagne transition-colors"
                      >
                        {p.name}
                      </Link>
                      <p className="font-mono text-xs text-muted">{p.sku}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge
                      variant={
                        group === "Attar Special" ? "indigo" : "champagne"
                      }
                    >
                      {group}
                    </Badge>
                    <Badge variant="outline">{p.fragranceFamily}</Badge>
                  </div>
                </TableCell>
                <TableCell className="text-right tabular-nums font-semibold text-charcoal">
                  {excl !== null ? `${formatInr(excl)}.00` : "Quote"}
                </TableCell>
                <TableCell className="text-right tabular-nums font-bold text-champagne">
                  {incl !== null ? `${formatInr(incl)}.00` : "Quote"}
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
                    <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />+
                    Quote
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

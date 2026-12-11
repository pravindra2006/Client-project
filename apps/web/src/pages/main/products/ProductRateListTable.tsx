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
import { formatInr } from "@/lib/utils";
import { toRateListRow } from "./rate-list-pdf";

function price(value: number | null) {
  return value !== null ? `${formatInr(value)}.00` : "Quote";
}

export function ProductRateListTable({ items }: { items: ProductDto[] }) {
  const { addItem } = useQuoteBasket();

  const rows = items.map((p) => ({
    p,
    row: toRateListRow(p),
    img: p.imagesJson?.[0],
    addToQuote: () =>
      addItem({
        productId: p.id,
        slug: p.slug,
        name: p.name,
        sku: p.sku,
        moq: p.moq,
        packaging: p.packagingSizes?.[0],
        imageUrl: p.imagesJson?.[0]?.url ?? null,
      }),
  }));

  return (
    <>
      {/* Portrait / mobile: full-width stacked cards, nothing hidden or scrolled */}
      <ul className="md:hidden space-y-3" aria-label="Fragrance rate list">
        {rows.map(({ p, row, img, addToQuote }) => (
          <li
            key={p.id}
            className="card-glare rounded-lg border border-border-subtle bg-surface p-4 shadow-2xs"
          >
            <div className="flex items-start gap-3">
              {img?.url ? (
                <img
                  src={img.url}
                  alt={img.alt || p.name}
                  loading="lazy"
                  decoding="async"
                  className="h-14 w-16 shrink-0 rounded border border-border-subtle bg-frame object-cover"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <Link
                  to={`/products/${p.slug}`}
                  className="block text-[15px] font-semibold leading-snug text-charcoal hover:text-champagne transition-colors"
                >
                  {p.name}
                </Link>
                <p className="mt-0.5 font-mono text-xs text-muted">{p.sku}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge
                    variant={
                      row.group === "Attar Special" ? "indigo" : "champagne"
                    }
                  >
                    {row.group}
                  </Badge>
                  {row.family ? (
                    <Badge variant="outline">{row.family}</Badge>
                  ) : null}
                </div>
              </div>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 rounded-md bg-champagne-soft/40 p-3">
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                  Excl. GST / Kg
                </dt>
                <dd className="mt-0.5 tabular-nums text-base font-semibold text-charcoal">
                  {price(row.excl)}
                </dd>
              </div>
              <div className="text-right">
                <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                  Incl. 18% GST
                </dt>
                <dd className="mt-0.5 tabular-nums text-base font-bold text-champagne">
                  {price(row.incl)}
                </dd>
              </div>
            </dl>

            <Button
              size="sm"
              variant="outline"
              className="mt-3 h-10 w-full"
              onClick={addToQuote}
            >
              <PackagePlus className="h-4 w-4" aria-hidden="true" />
              Add to Quote
            </Button>
          </li>
        ))}
      </ul>

      {/* Tablet landscape & desktop: table */}
      <div className="hidden md:block rounded-lg border border-border-subtle bg-surface overflow-hidden shadow-2xs">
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
            {rows.map(({ p, row, img, addToQuote }) => (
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
                        row.group === "Attar Special" ? "indigo" : "champagne"
                      }
                    >
                      {row.group}
                    </Badge>
                    {row.family ? (
                      <Badge variant="outline">{row.family}</Badge>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="text-right tabular-nums font-semibold text-charcoal whitespace-nowrap">
                  {price(row.excl)}
                </TableCell>
                <TableCell className="text-right tabular-nums font-bold text-champagne whitespace-nowrap">
                  {price(row.incl)}
                </TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" onClick={addToQuote}>
                    <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />+
                    Quote
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

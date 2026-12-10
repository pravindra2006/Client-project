import { Trash2 } from "lucide-react";
import type { ProductDto } from "@devashish/shared";
import {
  Button,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { formatInr } from "@/lib/utils";

export function ProductCatalogTable({
  products,
  onEdit,
  onDelete,
}: {
  products: ProductDto[];
  onEdit: (product: ProductDto) => void;
  onDelete: (id: string) => void;
}) {
  return (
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
        {products.map((p) => {
          const thumb = p.imagesJson?.[0]?.url;
          return (
            <TableRow key={p.id}>
              <TableCell className="font-mono text-xs whitespace-nowrap">
                {p.sku}
              </TableCell>
              <TableCell className="font-semibold">
                <div className="flex items-center gap-2.5">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={p.name}
                      className="h-9 w-9 shrink-0 rounded border border-border-subtle bg-frame p-0.5 object-contain"
                    />
                  ) : null}
                  <span>{p.name}</span>
                </div>
              </TableCell>
              <TableCell className="font-mono text-xs">
                {p.priceInr !== null ? formatInr(p.priceInr) : p.moq}
              </TableCell>
              <TableCell>
                <StatusBadge status={p.status} />
              </TableCell>
              <TableCell className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => onEdit(p)}>
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted hover:text-locked"
                  aria-label={`Delete ${p.name}`}
                  onClick={() => onDelete(p.id)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

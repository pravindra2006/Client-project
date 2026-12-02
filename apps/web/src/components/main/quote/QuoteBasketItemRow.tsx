import { Trash2 } from "lucide-react";
import { Button, Input } from "@/components/ui";
import type { QuoteBasketItem } from "@/lib/state";
import { cn } from "@/lib/utils";

export function QuoteBasketItemRow({
  item,
  onQuantityChange,
  onRemove,
  compact = false,
}: {
  item: QuoteBasketItem;
  onQuantityChange: (productId: string, quantity: string) => void;
  onRemove: (productId: string) => void;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border-subtle bg-ivory",
        compact
          ? "flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs bg-surface"
          : "p-4 space-y-2.5",
      )}
    >
      <div className="flex items-start justify-between gap-3 min-w-0 flex-1">
        <div className="flex items-center gap-3 min-w-0">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-10 w-10 shrink-0 rounded border border-border-subtle bg-frame object-contain p-0.5"
            />
          ) : null}
          <div className="min-w-0">
            <p
              className={cn(
                "truncate",
                compact
                  ? "font-semibold"
                  : "font-serif font-semibold text-base",
              )}
            >
              {item.name}
            </p>
            <p className="font-mono text-xs text-muted truncate">
              SKU: {item.sku}
              {!compact && item.moq ? ` | MOQ: ${item.moq}` : ""}
            </p>
          </div>
        </div>
        {!compact ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onRemove(item.productId)}
            aria-label={`Remove ${item.name} from Quote Basket`}
            className="h-8 w-8 shrink-0 text-muted hover:text-locked"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <Input
          value={item.quantity}
          onChange={(e) => onQuantityChange(item.productId, e.target.value)}
          aria-label={`Quantity for ${item.name}`}
          className={cn("h-8 text-xs", compact ? "w-28" : "w-full")}
        />
        {compact ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onRemove(item.productId)}
            aria-label={`Remove ${item.name} from Quote Basket`}
            className="h-8 w-8 shrink-0 text-muted hover:text-locked"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}

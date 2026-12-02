import { Link } from "react-router-dom";
import { FileText, MessageCircle, PackageCheck, X } from "lucide-react";
import { buildWhatsAppLink } from "@devashish/shared";
import {
  Badge,
  Button,
  EmptyState,
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui";
import { useQuoteBasket } from "@/lib/state";
import { QuoteBasketItemRow } from "./QuoteBasketItemRow";

export function QuoteDrawer({
  whatsappNumber,
}: {
  whatsappNumber?: string | null;
}) {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    removeItem,
    updateItemQuantity,
    clearBasket,
  } = useQuoteBasket();

  const whatsappUrl = buildWhatsAppLink(whatsappNumber, {
    items: items.map((i) => ({
      name: i.name,
      sku: i.sku,
      moq: i.moq,
      quantity: i.quantity,
    })),
  });

  return (
    <Sheet open={isDrawerOpen} onOpenChange={(open) => !open && closeDrawer()}>
      <SheetContent side="right" aria-describedby={undefined}>
        <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
          <div className="flex items-center gap-2">
            <PackageCheck
              className="h-5 w-5 text-champagne"
              aria-hidden="true"
            />
            <SheetTitle>B2B Quote Basket</SheetTitle>
            <Badge variant="champagne">{items.length}</Badge>
          </div>
          <SheetClose asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close drawer"
              className="h-8 w-8 text-muted"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Button>
          </SheetClose>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <EmptyState
              title="Your Quote Basket is empty"
              description="Add industrial fragrance formulations from the catalogue to request a consolidated B2B quotation."
              action={
                <Button
                  asChild
                  variant="primary"
                  size="sm"
                  onClick={closeDrawer}
                >
                  <Link to="/products">Browse Catalogue</Link>
                </Button>
              }
            />
          ) : (
            items.map((item) => (
              <QuoteBasketItemRow
                key={item.productId}
                item={item}
                onQuantityChange={updateItemQuantity}
                onRemove={removeItem}
              />
            ))
          )}
        </div>

        {items.length > 0 ? (
          <div className="border-t border-border-subtle bg-champagne-soft/40 p-6 space-y-3">
            <Button
              asChild
              variant="primary"
              className="w-full"
              onClick={closeDrawer}
            >
              <Link to="/enquiry">
                <FileText className="h-4 w-4" aria-hidden="true" />
                Request Formal Bulk Quotation
              </Link>
            </Button>
            {whatsappUrl ? (
              <Button asChild variant="outline" className="w-full">
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Send Basket on WhatsApp
                </a>
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              onClick={clearBasket}
              className="w-full text-xs text-muted hover:text-locked"
            >
              Clear Quote Basket
            </Button>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

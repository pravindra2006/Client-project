import * as React from "react";

export interface QuoteBasketItem {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  moq: string;
  packaging?: string;
  quantity: string;
  imageUrl?: string | null;
}

interface QuoteBasketContextValue {
  items: QuoteBasketItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (
    item: Omit<QuoteBasketItem, "quantity"> & { quantity?: string },
  ) => void;
  removeItem: (productId: string) => void;
  updateItemQuantity: (productId: string, quantity: string) => void;
  clearBasket: () => void;
}

const STORAGE_KEY = "dph_b2b_quote_basket_v1";

function isValidBasketItem(item: unknown): item is QuoteBasketItem {
  if (!item || typeof item !== "object") return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.productId === "string" &&
    typeof r.slug === "string" &&
    typeof r.name === "string" &&
    typeof r.sku === "string" &&
    typeof r.moq === "string" &&
    typeof r.quantity === "string"
  );
}

const QuoteBasketContext = React.createContext<QuoteBasketContextValue | null>(
  null,
);

export function QuoteBasketProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [items, setItems] = React.useState<QuoteBasketItem[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(isValidBasketItem);
        }
      }
    } catch {
      // Ignore invalid localStorage payload
    }
    return [];
  });
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);

  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore quota errors
    }
  }, [items]);

  const addItem = React.useCallback(
    (incoming: Omit<QuoteBasketItem, "quantity"> & { quantity?: string }) => {
      setItems((prev) => {
        const existing = prev.find((p) => p.productId === incoming.productId);
        if (existing) {
          return prev.map((p) =>
            p.productId === incoming.productId
              ? {
                  ...p,
                  packaging: incoming.packaging ?? p.packaging,
                  quantity: incoming.quantity ?? p.quantity,
                }
              : p,
          );
        }
        return [
          ...prev,
          {
            ...incoming,
            quantity: incoming.quantity || incoming.moq || "1 Lot",
          },
        ];
      });
      setIsDrawerOpen(true);
    },
    [],
  );

  const removeItem = React.useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const updateItemQuantity = React.useCallback(
    (productId: string, quantity: string) => {
      setItems((prev) =>
        prev.map((item) =>
          item.productId === productId ? { ...item, quantity } : item,
        ),
      );
    },
    [],
  );

  const clearBasket = React.useCallback(() => setItems([]), []);

  const value = React.useMemo<QuoteBasketContextValue>(
    () => ({
      items,
      isDrawerOpen,
      openDrawer: () => setIsDrawerOpen(true),
      closeDrawer: () => setIsDrawerOpen(false),
      addItem,
      removeItem,
      updateItemQuantity,
      clearBasket,
    }),
    [items, isDrawerOpen, addItem, removeItem, updateItemQuantity, clearBasket],
  );

  return (
    <QuoteBasketContext.Provider value={value}>
      {children}
    </QuoteBasketContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useQuoteBasket(): QuoteBasketContextValue {
  const ctx = React.useContext(QuoteBasketContext);
  if (!ctx) {
    throw new Error("useQuoteBasket must be used inside QuoteBasketProvider.");
  }
  return ctx;
}

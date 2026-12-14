'use client';

import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import type { CartLine, CartVariant, Product } from './types';
import { packUnitPrice, productPrice } from './format';
import { contentId, trackAddToCart } from './track';

const STORAGE_KEY = 'wsretail_cart';

/** One cart row per product + chosen variant, so Pink and Green stay separate lines. */
export function lineKey(line: Pick<CartLine, 'product' | 'variant'>): string {
  return `${line.product.id}:${line.variant?.id ?? 0}`;
}

/**
 * Unit price of a line: the chosen variant's own price, or the product's -
 * at its pack price when the quantity reaches a pack offer.
 */
export function linePrice(line: Pick<CartLine, 'product' | 'variant'> & { quantity?: number }): number {
  if (line.variant) return Number(line.variant.price);
  return line.quantity ? packUnitPrice(line.product, line.quantity) : productPrice(line.product);
}

export function lineImage(line: Pick<CartLine, 'product' | 'variant'>): string | null {
  return line.variant?.image || line.product.image;
}

interface CartContextValue {
  lines: CartLine[];
  add: (product: Product, quantity?: number, variant?: CartVariant) => void;
  remove: (key: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  clear: () => void;
  count: number;
  total: number;
  hydrated: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        // A variant product saved without a chosen variant (by an older
        // version of the store) can't be ordered, so it is dropped here.
        const saved = (JSON.parse(raw) as CartLine[]).filter((l) => l?.product && (!l.product.has_variants || l.variant));
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
        setLines(saved);
      }
    } catch {
      // Ignore a corrupted cart - starting empty beats crashing the page.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, hydrated]);

  const add = (product: Product, quantity = 1, variant?: CartVariant) => {
    // A variant product can only be added once an option is chosen.
    if (product.has_variants && !variant) return;
    const key = lineKey({ product, variant });
    setLines((prev) => {
      const existing = prev.find((l) => lineKey(l) === key);
      if (existing) {
        return prev.map((l) => (lineKey(l) === key ? { product, variant, quantity: l.quantity + quantity } : l));
      }
      return [...prev, { product, variant, quantity }];
    });
    setDrawerOpen(true);
    trackAddToCart({
      id: contentId(product.id, variant?.id),
      name: product.name,
      price: linePrice({ product, variant }),
      quantity,
      category: product.category,
      variant: variant?.label,
    });
  };

  const remove = (key: string) => {
    setLines((prev) => prev.filter((l) => lineKey(l) !== key));
  };

  const setQuantity = (key: string, quantity: number) => {
    if (quantity <= 0) return remove(key);
    setLines((prev) => prev.map((l) => (lineKey(l) === key ? { ...l, quantity } : l)));
  };

  const clear = () => setLines([]);

  const count = useMemo(() => lines.reduce((sum, l) => sum + l.quantity, 0), [lines]);
  const total = useMemo(() => lines.reduce((sum, l) => sum + l.quantity * linePrice(l), 0), [lines]);

  return (
    <CartContext.Provider
      value={{ lines, add, remove, setQuantity, clear, count, total, hydrated, drawerOpen, setDrawerOpen }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}

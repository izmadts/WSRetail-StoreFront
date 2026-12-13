'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { Product } from './types';

// Kept in this browser only: WSRetail has no wishlist API yet.
const STORAGE_KEY = 'wsretail_wishlist';

interface WishlistContextValue {
  items: Product[];
  has: (productId: number) => boolean;
  toggle: (product: Product) => void;
  remove: (productId: number) => void;
  hydrated: boolean;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Product[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // Ignore a corrupted list.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const has = (productId: number) => items.some((p) => p.id === productId);

  const toggle = (product: Product) =>
    setItems((prev) =>
      prev.some((p) => p.id === product.id) ? prev.filter((p) => p.id !== product.id) : [...prev, product]
    );

  const remove = (productId: number) => setItems((prev) => prev.filter((p) => p.id !== productId));

  return (
    <WishlistContext.Provider value={{ items, has, toggle, remove, hydrated }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}

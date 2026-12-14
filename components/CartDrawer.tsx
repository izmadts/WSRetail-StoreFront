'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { lineImage, lineKey, linePrice, useCart } from '@/lib/cart-context';
import { formatPrice } from '@/lib/format';
import ProductImage from './ProductImage';
import { BagIcon, CloseIcon, TrashIcon } from './icons';

export default function CartDrawer() {
  const { lines, total, drawerOpen, setDrawerOpen, setQuantity, remove } = useCart();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [drawerOpen, setDrawerOpen]);

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div className="absolute inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
      <aside className="absolute inset-y-0 right-0 flex w-96 max-w-[90vw] flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="font-semibold uppercase tracking-wide">Shopping cart</h2>
          <button type="button" aria-label="Close cart" onClick={() => setDrawerOpen(false)}>
            <CloseIcon />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <BagIcon width={48} height={48} className="text-gray-300" />
            <p className="text-gray-500">No products in the cart.</p>
            <Link
              href="/shop"
              onClick={() => setDrawerOpen(false)}
              className="rounded-md bg-accent px-6 py-2.5 text-sm font-medium text-white"
            >
              Return to shop
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-gray-100 overflow-y-auto px-5">
              {lines.map(({ product, quantity, variant }) => (
                <li key={lineKey({ product, variant })} className="flex gap-3 py-4">
                  <Link href={`/${product.slug}`} onClick={() => setDrawerOpen(false)} className="shrink-0">
                    <ProductImage src={lineImage({ product, variant })} alt={product.name} className="h-20 w-20 rounded-md" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/${product.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="line-clamp-2 text-sm font-medium hover:text-accent"
                    >
                      {product.name}
                    </Link>
                    {variant && <span className="block text-xs text-gray-500">{variant.label}</span>}
                    <p className="mt-1 text-sm text-gray-500">
                      {quantity} × {formatPrice(linePrice({ product, variant, quantity }))}
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex items-center rounded border border-gray-300 text-sm">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          className="h-7 w-7 hover:bg-gray-100"
                          onClick={() => setQuantity(lineKey({ product, variant }), quantity - 1)}
                        >
                          −
                        </button>
                        <span className="w-8 text-center">{quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          className="h-7 w-7 hover:bg-gray-100"
                          onClick={() => setQuantity(lineKey({ product, variant }), quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${product.name}`}
                        onClick={() => remove(lineKey({ product, variant }))}
                        className="text-gray-400 hover:text-red-600"
                      >
                        <TrashIcon width={18} height={18} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-gray-200 px-5 py-4">
              <div className="flex justify-between text-base font-semibold">
                <span>Subtotal</span>
                <span>{formatPrice(total)}</span>
              </div>
              <Link
                href="/cart"
                onClick={() => setDrawerOpen(false)}
                className="block rounded-md border border-gray-900 py-2.5 text-center text-sm font-medium hover:bg-gray-50"
              >
                View cart
              </Link>
              <Link
                href="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="block rounded-md bg-accent py-2.5 text-center text-sm font-medium text-white hover:brightness-110"
              >
                Checkout
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

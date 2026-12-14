'use client';

import Link from 'next/link';
import { lineImage, lineKey, linePrice, useCart } from '@/lib/cart-context';
import { formatPrice } from '@/lib/format';
import ProductImage from '@/components/ProductImage';
import { Container, EmptyState, PageHeader } from '@/components/ui';
import { TrashIcon } from '@/components/icons';

export default function CartPage() {
  const { lines, total, setQuantity, remove, hydrated } = useCart();

  return (
    <>
      <PageHeader title="Shopping cart" crumbs={[{ label: 'Cart' }]} />
      <Container className="py-10">
        {!hydrated ? null : lines.length === 0 ? (
          <EmptyState
            title="Your cart is currently empty"
            text="Browse the shop and add products you like."
            action={{ label: 'Return to shop', href: '/shop' }}
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            <div className="overflow-hidden rounded-lg border border-gray-200">
              <table className="w-full text-sm">
                <thead className="hidden bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500 sm:table-header-group">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Price</th>
                    <th className="px-4 py-3 font-semibold">Quantity</th>
                    <th className="px-4 py-3 text-right font-semibold">Subtotal</th>
                    <th className="px-2 py-3"><span className="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {lines.map(({ product, quantity, variant }) => {
                    const price = linePrice({ product, variant, quantity });
                    const key = lineKey({ product, variant });
                    return (
                      <tr key={key} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:table-row sm:p-0">
                        <td className="flex w-full items-center gap-3 sm:w-auto sm:px-4 sm:py-4">
                          <Link href={`/${product.slug}`} className="shrink-0">
                            <ProductImage src={lineImage({ product, variant })} alt={product.name} className="h-16 w-16 rounded-md" />
                          </Link>
                          <div>
                            <Link href={`/${product.slug}`} className="line-clamp-2 font-medium hover:text-accent">
                              {product.name}
                            </Link>
                            {variant && <span className="block text-xs text-gray-500">{variant.label}</span>}
                          </div>
                        </td>
                        <td className="text-gray-600 sm:px-4">{formatPrice(price)}</td>
                        <td className="sm:px-4">
                          <div className="inline-flex items-center rounded border border-gray-300">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              className="h-9 w-9 hover:bg-gray-100"
                              onClick={() => setQuantity(key, quantity - 1)}
                            >
                              −
                            </button>
                            <span className="w-10 text-center">{quantity}</span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              className="h-9 w-9 hover:bg-gray-100"
                              onClick={() => setQuantity(key, quantity + 1)}
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="ml-auto font-semibold sm:px-4 sm:text-right">{formatPrice(price * quantity)}</td>
                        <td className="sm:px-2">
                          <button
                            type="button"
                            aria-label={`Remove ${product.name}`}
                            onClick={() => remove(key)}
                            className="p-1 text-gray-400 hover:text-red-600"
                          >
                            <TrashIcon width={18} height={18} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="border-t border-gray-200 bg-gray-50 px-4 py-3">
                <Link href="/shop" className="text-sm font-medium text-gray-700 hover:text-accent">
                  ← Continue shopping
                </Link>
              </div>
            </div>

            <aside className="h-fit rounded-lg border border-gray-200 p-6">
              <h2 className="mb-4 text-lg font-bold uppercase tracking-wide">Cart totals</h2>
              <div className="flex justify-between border-b border-gray-100 py-3 text-sm">
                <span className="text-gray-600">Subtotal</span>
                <span className="font-medium">{formatPrice(total)}</span>
              </div>
              <div className="flex justify-between border-b border-gray-100 py-3 text-sm">
                <span className="text-gray-600">Shipping</span>
                <span className="text-right text-gray-500">Calculated when the order is placed</span>
              </div>
              <div className="flex justify-between py-4 text-lg font-bold">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
              <Link
                href="/checkout"
                className="block rounded-md bg-accent py-3 text-center font-semibold text-white hover:brightness-110"
              >
                Proceed to checkout
              </Link>
            </aside>
          </div>
        )}
      </Container>
    </>
  );
}

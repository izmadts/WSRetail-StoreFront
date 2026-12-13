'use client';

import Link from 'next/link';
import { useWishlist } from '@/lib/wishlist-context';
import { useCart } from '@/lib/cart-context';
import { formatPrice, productPrice } from '@/lib/format';
import ProductImage from '@/components/ProductImage';
import { Container, EmptyState, PageHeader } from '@/components/ui';
import { CloseIcon } from '@/components/icons';

export default function WishlistPage() {
  const { items, remove, hydrated } = useWishlist();
  const { add } = useCart();

  return (
    <>
      <PageHeader title="Wishlist" crumbs={[{ label: 'Wishlist' }]} />
      <Container className="py-10">
        {!hydrated ? null : items.length === 0 ? (
          <EmptyState
            title="Your wishlist is empty"
            text="Tap the heart on any product to save it here."
            action={{ label: 'Return to shop', href: '/shop' }}
          />
        ) : (
          <>
            <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
              {items.map((product) => (
                <li key={product.id} className="flex flex-wrap items-center gap-4 p-4">
                  <button
                    type="button"
                    aria-label={`Remove ${product.name} from wishlist`}
                    onClick={() => remove(product.id)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <CloseIcon width={18} height={18} />
                  </button>
                  <Link href={`/${product.slug}`} className="shrink-0">
                    <ProductImage src={product.image} alt={product.name} className="h-16 w-16 rounded-md" />
                  </Link>
                  <Link href={`/${product.slug}`} className="min-w-40 flex-1 font-medium hover:text-accent">
                    {product.name}
                  </Link>
                  <span className="font-semibold">{formatPrice(productPrice(product))}</span>
                  {product.has_variants ? (
                    <Link
                      href={`/${product.slug}`}
                      className="rounded-md bg-accent px-5 py-2 text-sm font-medium text-white hover:brightness-110"
                    >
                      Select options
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => add(product, 1)}
                      className="rounded-md bg-accent px-5 py-2 text-sm font-medium text-white hover:brightness-110"
                    >
                      Add to cart
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-gray-500">
              Saved on this device. Prices shown are from when you saved each item; the store confirms the final price when you place your order.
            </p>
          </>
        )}
      </Container>
    </>
  );
}

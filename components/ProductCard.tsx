import Link from 'next/link';
import type { Product } from '@/lib/types';
import { formatPrice, productDiscount, productPrice, toCartProduct } from '@/lib/format';
import ProductImage from './ProductImage';
import { AddToCartButton, WishlistButton } from './CartButtons';

export default function ProductCard({ product }: { product: Product }) {
  const inStock = product.in_stock ?? product.current_stock > 0;
  const secondImage = product.images?.find((img) => img && img !== product.image);
  const slim = toCartProduct(product);
  const discount = productDiscount(product);

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden bg-gray-50">
        <Link href={`/${product.slug}`} aria-label={product.name}>
          <ProductImage
            src={product.image}
            alt={product.name}
            className={`h-full w-full transition duration-500 ${secondImage ? 'group-hover:opacity-0' : 'group-hover:scale-105'}`}
          />
          {secondImage && (
            <ProductImage
              src={secondImage}
              alt=""
              className="absolute inset-0 h-full w-full opacity-0 transition duration-500 group-hover:opacity-100"
            />
          )}
        </Link>
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {discount && (
            <span className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
              -{discount.percent}%
            </span>
          )}
          {!inStock && (
            <span className="rounded bg-gray-900/85 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-white">
              Backorder
            </span>
          )}
        </div>
        <div className="absolute right-2 top-2">
          <WishlistButton product={slim} />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        {product.category && (
          <span className="truncate text-xs uppercase tracking-wide text-gray-400">{product.category}</span>
        )}
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-5 text-gray-800">
          <Link href={`/${product.slug}`} className="hover:text-accent">
            {product.name}
          </Link>
        </h3>
        <p className="mt-auto pt-1 text-base font-semibold text-gray-900">
          {product.has_variants && <span className="mr-1 text-xs font-normal text-gray-500">From</span>}
          {formatPrice(productPrice(product))}
          {discount && (
            <s className="ml-2 text-sm font-normal text-gray-400">{formatPrice(discount.compareAt)}</s>
          )}
        </p>
        <div className="pt-2">
          <AddToCartButton product={slim} compact />
        </div>
      </div>
    </div>
  );
}

export function ProductGrid({ products, columns = 4 }: { products: Product[]; columns?: 4 | 5 | 3 }) {
  const cols =
    columns === 5
      ? 'lg:grid-cols-5'
      : columns === 3
        ? 'lg:grid-cols-3'
        : 'lg:grid-cols-4';
  return (
    <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 ${cols}`}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

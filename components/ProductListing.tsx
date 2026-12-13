import Link from 'next/link';
import { Suspense } from 'react';
import type { CategoryWithSlug, Product } from '@/lib/types';
import { formatPrice, productPrice } from '@/lib/format';
import { ProductGrid } from './ProductCard';
import SortSelect from './SortSelect';
import { EmptyState, StoreUnavailable } from './ui';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

const PAGE_SIZE = 16;

export type ListingParams = { [key: string]: string | string[] | undefined };

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? '';
}

/**
 * Shop / category / search listing. Filtering, sorting and paging happen
 * here on the server, over the full catalog the API returns (it has no
 * paging or sorting of its own).
 */
export default function ProductListing({
  products,
  available,
  categories,
  params,
  basePath,
  activeCategory,
}: {
  products: Product[];
  available: boolean;
  categories: CategoryWithSlug[];
  params: ListingParams;
  basePath: string;
  activeCategory?: CategoryWithSlug;
}) {
  const q = one(params.q).trim();
  const sort = one(params.sort);
  const min = Number(one(params.min)) || 0;
  const max = Number(one(params.max)) || 0;
  const inStockOnly = one(params.stock) === '1';
  const requestedPage = Math.max(1, Math.floor(Number(one(params.page)) || 1));

  let list = products;
  if (activeCategory) list = list.filter((p) => p.category_id === activeCategory.id);
  if (q) {
    const needle = q.toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        p.code?.toLowerCase().includes(needle) ||
        p.brand?.toLowerCase().includes(needle)
    );
  }
  if (min) list = list.filter((p) => productPrice(p) >= min);
  if (max) list = list.filter((p) => productPrice(p) <= max);
  if (inStockOnly) list = list.filter((p) => p.in_stock ?? p.current_stock > 0);

  list = [...list];
  if (sort === 'price-asc') list.sort((a, b) => productPrice(a) - productPrice(b));
  else if (sort === 'price-desc') list.sort((a, b) => productPrice(b) - productPrice(a));
  else if (sort === 'newest') list.sort((a, b) => b.id - a.id);
  else if (sort === 'name-desc') list.sort((a, b) => b.name.localeCompare(a.name));

  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pages);
  const pageItems = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const counts = new Map<number, number>();
  for (const p of products) if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);

  const hrefWith = (changes: Record<string, string | null>) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      const val = one(v);
      if (val) sp.set(k, val);
    }
    for (const [k, v] of Object.entries(changes)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
      <aside className="order-2 space-y-8 lg:order-1">
        {categories.length > 0 && (
          <div>
            <h2 className="mb-3 border-b border-gray-200 pb-2 text-sm font-bold uppercase tracking-wider">
              Product categories
            </h2>
            <ul className="max-h-80 space-y-1 overflow-y-auto pr-1 text-sm lg:max-h-none">
              <li>
                <Link
                  href={q ? `/shop?q=${encodeURIComponent(q)}` : '/shop'}
                  className={`flex justify-between py-1 hover:text-accent ${!activeCategory ? 'font-semibold text-accent' : 'text-gray-700'}`}
                >
                  All products <span className="text-gray-400">({products.length})</span>
                </Link>
              </li>
              {categories.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/product-category/${c.slug}`}
                    className={`flex justify-between gap-2 py-1 hover:text-accent ${activeCategory?.id === c.id ? 'font-semibold text-accent' : 'text-gray-700'}`}
                  >
                    <span className="truncate">{c.name}</span>
                    <span className="text-gray-400">({counts.get(c.id) ?? 0})</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <form action={basePath} method="get" className="space-y-3">
          <h2 className="border-b border-gray-200 pb-2 text-sm font-bold uppercase tracking-wider">Filter by price</h2>
          {q && <input type="hidden" name="q" value={q} />}
          {sort && <input type="hidden" name="sort" value={sort} />}
          <div className="flex items-center gap-2">
            <input
              type="number"
              name="min"
              min={0}
              defaultValue={min || ''}
              placeholder="Min"
              aria-label="Minimum price"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
            <span className="text-gray-400">–</span>
            <input
              type="number"
              name="max"
              min={0}
              defaultValue={max || ''}
              placeholder="Max"
              aria-label="Maximum price"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" name="stock" value="1" defaultChecked={inStockOnly} className="accent-[var(--accent)]" />
            In stock only
          </label>
          <div className="flex gap-2">
            <button type="submit" className="rounded-md bg-accent px-5 py-2 text-sm font-medium text-white hover:brightness-110">
              Filter
            </button>
            {(min || max || inStockOnly) && (
              <Link
                href={hrefWith({ min: null, max: null, stock: null, page: null })}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
              >
                Clear
              </Link>
            )}
          </div>
        </form>
      </aside>

      <section className="order-1 lg:order-2">
        {!available ? (
          <StoreUnavailable />
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-500">
                {total === 0
                  ? 'No results'
                  : `Showing ${from}–${to} of ${total} ${total === 1 ? 'result' : 'results'}`}
                {q && (
                  <>
                    {' '}for <span className="font-semibold text-gray-800">&ldquo;{q}&rdquo;</span>
                  </>
                )}
                {(min > 0 || max > 0) && (
                  <span>
                    {' '}· {min ? formatPrice(min) : formatPrice(0)} – {max ? formatPrice(max) : 'any'}
                  </span>
                )}
              </p>
              <Suspense>
                <SortSelect value={sort} />
              </Suspense>
            </div>

            {pageItems.length === 0 ? (
              <EmptyState
                title="No products found"
                text="Try a different search term, category or price range."
                action={{ label: 'View all products', href: '/shop' }}
              />
            ) : (
              <ProductGrid products={pageItems} columns={4} />
            )}

            {pages > 1 && (
              <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
                {page > 1 && (
                  <PageLink href={hrefWith({ page: page > 2 ? String(page - 1) : null })} label="Previous page">
                    <ChevronLeftIcon width={16} height={16} />
                  </PageLink>
                )}
                {pageNumbers(page, pages).map((n, i) =>
                  n === 0 ? (
                    <span key={`gap-${i}`} className="px-1 text-gray-400">
                      …
                    </span>
                  ) : (
                    <PageLink key={n} href={hrefWith({ page: n > 1 ? String(n) : null })} active={n === page} label={`Page ${n}`}>
                      {n}
                    </PageLink>
                  )
                )}
                {page < pages && (
                  <PageLink href={hrefWith({ page: String(page + 1) })} label="Next page">
                    <ChevronRightIcon width={16} height={16} />
                  </PageLink>
                )}
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function pageNumbers(current: number, total: number): number[] {
  const set = new Set([1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: number[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push(0);
    out.push(n);
  });
  return out;
}

function PageLink({
  href,
  active = false,
  label,
  children,
}: {
  href: string;
  active?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      className={`flex h-10 min-w-10 items-center justify-center rounded-md border px-3 text-sm ${
        active ? 'border-accent bg-accent text-white' : 'border-gray-300 text-gray-700 hover:border-accent hover:text-accent'
      }`}
    >
      {children}
    </Link>
  );
}

import Link from 'next/link';
import type { Appearance, CategoryWithSlug } from '@/lib/types';
import { ChevronDownIcon, GridIcon, SearchIcon } from './icons';
import { HeaderIcons, MobileMenu } from './HeaderClient';
import Logo from './Logo';

export function navLinksFor(appearance: Appearance) {
  // The store's own menu from WSRetail (Settings > Ecommerce > Appearance);
  // Home + Shop when none is configured.
  return appearance.nav_links.length
    ? appearance.nav_links
    : [
        { label: 'Home', url: '/' },
        { label: 'Shop', url: '/shop' },
      ];
}

export default function Header({
  appearance,
  categories,
}: {
  appearance: Appearance;
  categories: CategoryWithSlug[];
}) {
  const links = navLinksFor(appearance);

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      <div className="bg-header text-header-fg">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 lg:gap-8 lg:py-4">
          <MobileMenu links={links} categories={categories} />

          <Link href="/" className="shrink-0" aria-label={`${appearance.brand_name} home`}>
            <Logo appearance={appearance} />
          </Link>

          <form action="/shop" method="get" role="search" className="hidden flex-1 md:flex">
            <div className="flex w-full overflow-hidden rounded-md border-2 border-accent bg-white">
              {categories.length > 0 && (
                <select
                  name="category"
                  aria-label="Category"
                  defaultValue=""
                  className="hidden max-w-44 border-r border-gray-200 bg-gray-50 px-3 text-sm text-gray-700 focus:outline-none lg:block"
                >
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
              <input
                type="search"
                name="q"
                placeholder="Search for products..."
                aria-label="Search products"
                className="min-w-0 flex-1 px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
              />
              <button type="submit" className="bg-accent px-5 text-white" aria-label="Search">
                <SearchIcon />
              </button>
            </div>
          </form>

          <HeaderIcons />
        </div>

        <form action="/shop" method="get" role="search" className="px-4 pb-3 md:hidden">
          <div className="flex overflow-hidden rounded-md border border-gray-300 bg-white">
            <input
              type="search"
              name="q"
              placeholder="Search for products..."
              aria-label="Search products"
              className="min-w-0 flex-1 px-3 py-2 text-sm text-gray-900 focus:outline-none"
            />
            <button type="submit" className="bg-accent px-4 text-white" aria-label="Search">
              <SearchIcon width={18} height={18} />
            </button>
          </div>
        </form>
      </div>

      <nav aria-label="Main" className="hidden border-t border-gray-200 bg-white lg:block">
        <div className="mx-auto flex max-w-7xl items-stretch gap-6 px-4">
          {categories.length > 0 && (
            <div className="group relative">
              <button
                type="button"
                className="flex h-full w-60 items-center gap-2 bg-accent px-4 py-3 text-sm font-semibold uppercase tracking-wide text-white"
              >
                <GridIcon width={18} height={18} />
                Browse categories
                <ChevronDownIcon width={16} height={16} className="ml-auto" />
              </button>
              <ul className="invisible absolute left-0 top-full z-50 max-h-[70vh] w-60 overflow-y-auto border border-gray-200 bg-white py-2 opacity-0 shadow-xl transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                {categories.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/product-category/${c.slug}`}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-accent"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <ul className="flex items-center gap-7">
            {links.map((l) => (
              <li key={`${l.label}-${l.url}`}>
                <Link
                  href={l.url}
                  className="py-3 text-sm font-semibold uppercase tracking-wide text-gray-800 hover:text-accent"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  );
}

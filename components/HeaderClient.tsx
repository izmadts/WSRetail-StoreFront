'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useCart } from '@/lib/cart-context';
import { useWishlist } from '@/lib/wishlist-context';
import { formatPrice } from '@/lib/format';
import type { CategoryWithSlug, NavLink } from '@/lib/types';
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, UserIcon } from './icons';

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-2 -top-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
      {count > 99 ? '99+' : count}
    </span>
  );
}

export function HeaderIcons() {
  const { customer } = useAuth();
  const { count, total, hydrated, setDrawerOpen } = useCart();
  const wishlist = useWishlist();

  return (
    <div className="ml-auto flex items-center gap-4 sm:gap-6">
      <Link href={customer ? '/account' : '/login'} className="flex items-center gap-2 hover:opacity-80">
        <UserIcon width={24} height={24} />
        <span className="hidden text-left text-xs leading-tight xl:block">
          <span className="block opacity-70">{customer ? 'Hello,' : 'Sign in'}</span>
          <span className="block font-semibold">{customer ? customer.name.split(' ')[0] : 'My account'}</span>
        </span>
      </Link>

      <Link href="/wishlist" className="relative hidden hover:opacity-80 sm:block" aria-label="Wishlist">
        <HeartIcon width={24} height={24} />
        <Badge count={wishlist.hydrated ? wishlist.items.length : 0} />
      </Link>

      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        className="flex items-center gap-2 hover:opacity-80"
        aria-label="Open cart"
      >
        <span className="relative mr-1.5">
          <BagIcon width={24} height={24} />
          <Badge count={hydrated ? count : 0} />
        </span>
        <span className="hidden text-left text-xs leading-tight xl:block">
          <span className="block opacity-70">My cart</span>
          <span className="block font-semibold">{formatPrice(hydrated ? total : 0)}</span>
        </span>
      </button>
    </div>
  );
}

export function MobileMenu({ links, categories }: { links: NavLink[]; categories: CategoryWithSlug[] }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'menu' | 'categories'>('menu');
  const pathname = usePathname();

  // eslint-disable-next-line react-hooks/set-state-in-effect -- close the drawer after navigating
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <button type="button" className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
        <MenuIcon width={26} height={26} />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col bg-white text-gray-900 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
              <span className="font-semibold">Menu</span>
              <button type="button" aria-label="Close menu" onClick={() => setOpen(false)}>
                <CloseIcon />
              </button>
            </div>
            <div className="grid grid-cols-2 border-b border-gray-200 text-sm font-semibold uppercase">
              {(['menu', 'categories'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`py-3 ${tab === t ? 'border-b-2 border-accent text-accent' : 'text-gray-500'}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <ul className="flex-1 overflow-y-auto py-2">
              {(tab === 'menu'
                ? [...links, { label: 'Wishlist', url: '/wishlist' }, { label: 'My orders', url: '/orders' }]
                : categories.map((c) => ({ label: c.name, url: `/product-category/${c.slug}` }))
              ).map((l) => (
                <li key={`${l.label}-${l.url}`}>
                  <Link href={l.url} className="block border-b border-gray-100 px-4 py-3 text-sm hover:text-accent">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

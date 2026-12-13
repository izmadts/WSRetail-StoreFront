'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import type { Customer } from '@/lib/types';
import { Container, PageHeader } from './ui';

const NAV = [
  { href: '/account', label: 'Dashboard' },
  { href: '/orders', label: 'Orders' },
  { href: '/wishlist', label: 'Wishlist' },
];

/**
 * Signed-in area wrapper: sends guests to /login (and back here after),
 * renders the account sidebar, and hands the customer to its children.
 */
export default function AccountShell({
  title,
  crumbs,
  children,
}: {
  title: string;
  crumbs: { label: string; href?: string }[];
  children: (customer: Customer) => React.ReactNode;
}) {
  const { customer, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !customer) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, customer, router, pathname]);

  if (!customer) return null;

  return (
    <>
      <PageHeader title={title} crumbs={crumbs} />
      <Container className="grid gap-8 py-10 md:grid-cols-[220px_1fr]">
        <nav aria-label="Account" className="h-fit rounded-lg border border-gray-200">
          <ul className="divide-y divide-gray-100 text-sm">
            {NAV.map((n) => {
              const active = n.href === '/orders' ? pathname.startsWith('/orders') : pathname === n.href;
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    className={`block px-4 py-3 ${active ? 'border-l-2 border-accent font-semibold text-accent' : 'text-gray-700 hover:text-accent'}`}
                  >
                    {n.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push('/');
                }}
                className="block w-full px-4 py-3 text-left text-gray-700 hover:text-red-600"
              >
                Sign out
              </button>
            </li>
          </ul>
        </nav>
        <div className="min-w-0">{children(customer)}</div>
      </Container>
    </>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import type { Order } from '@/lib/types';
import AccountShell from '@/components/AccountShell';
import OrderStatus from '@/components/OrderStatus';
import { EmptyState } from '@/components/ui';

export default function OrdersPage() {
  const { customer } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!customer) return;
    api
      .orders()
      .then(setOrders)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load your orders.'));
  }, [customer]);

  return (
    <AccountShell title="My orders" crumbs={[{ label: 'My account', href: '/account' }, { label: 'Orders' }]}>
      {() =>
        error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : orders === null ? (
          <p className="text-sm text-gray-400">Loading…</p>
        ) : orders.length === 0 ? (
          <EmptyState title="No orders yet" action={{ label: 'Browse products', href: '/shop' }} />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-medium">{o.invoice_no}</td>
                    <td className="px-4 py-3 text-gray-600">{o.sale_date}</td>
                    <td className="px-4 py-3">
                      <OrderStatus status={o.status} label={o.status_label} />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">{formatPrice(o.total_amount)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/orders/${o.id}`} className="font-medium text-accent hover:underline">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
    </AccountShell>
  );
}

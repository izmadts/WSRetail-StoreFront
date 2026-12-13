'use client';

import Link from 'next/link';
import AccountShell from '@/components/AccountShell';

export default function AccountPage() {
  return (
    <AccountShell title="My account" crumbs={[{ label: 'My account' }]}>
      {(customer) => (
        <div className="space-y-6">
          <p className="text-gray-700">
            Hello <span className="font-semibold">{customer.name}</span>. From your account you can view your{' '}
            <Link href="/orders" className="text-accent hover:underline">
              recent orders
            </Link>{' '}
            and your saved details.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-gray-200 p-5">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider">Account details</h2>
              <dl className="space-y-2 text-sm">
                <Row label="Name" value={customer.name} />
                <Row label="Phone" value={customer.phone} />
                <Row label="Email" value={customer.email} />
                <Row label="Orders placed" value={String(customer.order_count)} />
              </dl>
            </div>
            <div className="rounded-lg border border-gray-200 p-5">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider">Saved address</h2>
              {customer.address || customer.city ? (
                <address className="text-sm not-italic leading-6 text-gray-700">
                  {customer.address}
                  {customer.address && customer.city && <br />}
                  {customer.city}
                </address>
              ) : (
                <p className="text-sm text-gray-500">No address saved yet. It is added from your first order.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </AccountShell>
  );
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

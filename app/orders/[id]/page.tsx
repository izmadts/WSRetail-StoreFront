'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import type { Order } from '@/lib/types';
import AccountShell from '@/components/AccountShell';
import OrderStatus from '@/components/OrderStatus';
import ProductImage from '@/components/ProductImage';
import { CheckIcon } from '@/components/icons';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { customer } = useAuth();
  const justPlaced = useSearchParams().get('placed') === '1';

  const [order, setOrder] = useState<Order | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api
      .order(Number(id))
      .then((o) => {
        setOrder(o);
        setState('ready');
      })
      .catch(() => setState('missing'));
  }, [id]);

  useEffect(() => {
    if (customer) load();
  }, [customer, load]);

  const cancel = async () => {
    if (!order || !confirm('Cancel this order?')) return;
    setCancelling(true);
    setError(null);
    try {
      await api.cancelOrder(order.id);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel the order.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <AccountShell
      title={order ? `Order ${order.invoice_no}` : 'Order'}
      crumbs={[{ label: 'My account', href: '/account' }, { label: 'Orders', href: '/orders' }, { label: order?.invoice_no ?? 'Order' }]}
    >
      {() =>
        state === 'loading' ? (
          <p className="text-sm text-gray-400">Loading…</p>
        ) : state === 'missing' || !order ? (
          <p className="text-sm text-gray-500">Order not found.</p>
        ) : (
          <div className="space-y-6">
            {justPlaced && (
              <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-4 text-green-800">
                <CheckIcon className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">Thank you. Your order has been received.</p>
                  <p className="text-sm">The store will confirm it shortly and contact you about delivery.</p>
                </div>
              </div>
            )}

            <ul className="grid gap-4 rounded-lg border border-dashed border-gray-300 p-4 text-sm sm:grid-cols-4">
              <Summary label="Order number" value={order.invoice_no} />
              <Summary label="Date" value={order.sale_date} />
              <Summary label="Total" value={formatPrice(order.total_amount)} />
              <Summary label="Payment method" value={order.payment_method || 'Cash on Delivery'} />
            </ul>

            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-600">Status:</span>
              <OrderStatus status={order.status} label={order.status_label} />
            </div>

            {order.shipment?.tracking_number && (
              <div className="rounded-lg border border-gray-200 p-4 text-sm">
                <p className="font-semibold">Dispatched</p>
                <p className="mt-1 text-gray-600">
                  Courier: <span className="font-medium capitalize text-gray-900">{order.shipment.courier}</span>
                  {' · '}Tracking number:{' '}
                  <span className="select-all font-mono font-medium text-gray-900">{order.shipment.tracking_number}</span>
                </p>
                {order.shipment.status && (
                  <p className="mt-1 text-gray-600">
                    Latest status: <span className="font-medium text-gray-900">{order.shipment.status}</span>
                  </p>
                )}
              </div>
            )}

            <div className="overflow-hidden rounded-lg border border-gray-200">
              <h2 className="border-b border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold uppercase tracking-wider">
                Order details
              </h2>
              <ul className="divide-y divide-gray-100">
                {order.items?.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 p-4">
                    <ProductImage src={item.product_image} alt={item.product_name} className="h-14 w-14 shrink-0 rounded-md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {item.product_name}
                        {item.variant_label && <span className="font-normal text-gray-500"> ({item.variant_label})</span>}
                      </p>
                      <p className="text-xs text-gray-500">
                        {item.quantity} {item.product_unit} × {formatPrice(item.unit_price)}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">{formatPrice(item.total_price)}</p>
                  </li>
                ))}
              </ul>
              <dl className="space-y-1.5 border-t border-gray-200 p-4 text-sm">
                <Line label="Subtotal" value={formatPrice(order.sub_total)} />
                {order.discount > 0 && <Line label="Discount" value={`−${formatPrice(order.discount)}`} />}
                {order.tax > 0 && <Line label="Tax" value={formatPrice(order.tax)} />}
                <Line label="Shipping" value={order.shipping_cost > 0 ? formatPrice(order.shipping_cost) : 'Free'} />
                <div className="flex justify-between pt-2 text-base font-bold">
                  <dt>Total</dt>
                  <dd>{formatPrice(order.total_amount)}</dd>
                </div>
              </dl>
            </div>

            {order.shipping_address && (
              <div className="rounded-lg border border-gray-200 p-4">
                <h2 className="mb-2 text-sm font-bold uppercase tracking-wider">Shipping address</h2>
                <address className="text-sm not-italic leading-6 text-gray-700">
                  {[
                    order.shipping_address.name,
                    order.shipping_address.address_1,
                    order.shipping_address.address_2,
                    [order.shipping_address.city, order.shipping_address.state].filter(Boolean).join(', '),
                    order.shipping_address.phone,
                  ]
                    .filter(Boolean)
                    .map((line, i) => (
                      <span key={i} className="block">
                        {line}
                      </span>
                    ))}
                </address>
              </div>
            )}

            {order.notes && (
              <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-700">
                <span className="font-medium">Note:</span> {order.notes}
              </div>
            )}

            {error && <p className="text-sm text-red-600">{error}</p>}

            {order.status === 'draft' && (
              <button
                type="button"
                onClick={cancel}
                disabled={cancelling}
                className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                {cancelling ? 'Cancelling…' : 'Cancel order'}
              </button>
            )}
          </div>
        )
      }
    </AccountShell>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <li>
      <span className="block text-xs uppercase tracking-wide text-gray-500">{label}</span>
      <span className="font-semibold">{value}</span>
    </li>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-gray-600">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { linePrice, useCart } from '@/lib/cart-context';
import { api, connect } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { contentId, metaBrowserIds, newEventId, trackInitiateCheckout, trackPurchase, type TrackItem } from '@/lib/track';
import { normalizePhone, PAKISTAN_CITIES } from '@/lib/pakistan';
import type { CheckoutQuote, SalesSettings, StorefrontOptions } from '@/lib/types';
import type { CartLine, PaymentMethod } from '@/lib/types';
import type { OrderLinePayload } from '@/lib/api';
import { imageUrl } from '@/lib/config';
import { Container, EmptyState, PageHeader } from '@/components/ui';

const COD: PaymentMethod = { id: 0, code: 'cod', name: 'Cash on Delivery', description: 'Pay with cash when your order is delivered.' };

function toTrackItems(lines: CartLine[]): TrackItem[] {
  return lines.map((l) => ({
    id: contentId(l.product.id, l.variant?.id),
    name: l.product.name,
    price: linePrice(l),
    quantity: l.quantity,
    category: l.product.category,
    variant: l.variant?.label,
  }));
}

const inputClass =
  'w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent';

function Field({
  label,
  required = false,
  children,
  className = '',
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm text-gray-700">
        {label} {required && <span className="text-red-600">*</span>}
      </span>
      {children}
    </label>
  );
}

export default function CheckoutForm({ options, sales }: { options: StorefrontOptions; sales: SalesSettings }) {
  const { customer, loading: authLoading, login } = useAuth();
  const { lines, total, clear, hydrated } = useCart();
  const router = useRouter();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    address_2: '',
    city: '',
    state: '',
    notes: '',
  });
  const [prefilled, setPrefilled] = useState(false);
  const [methods, setMethods] = useState<PaymentMethod[]>([COD]);
  const [method, setMethod] = useState(COD.name);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Settings > Ecommerce > Offers: coupon, prepaid discount, checkout upsell.
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState('');
  const [couponError, setCouponError] = useState('');
  const [upsellOn, setUpsellOn] = useState(false);
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const upsell = sales.upsell && !lines.some((l) => l.product.id === sales.upsell!.product_id) ? sales.upsell : null;
  const orderItems: OrderLinePayload[] = [
    ...lines.map((l) => ({
      product_id: l.product.id,
      quantity: l.quantity,
      ...(l.variant ? { product_variant_id: l.variant.id } : {}),
    })),
    ...(upsell && upsellOn ? [{ product_id: upsell.product_id, quantity: 1, upsell: true }] : []),
  ];
  const itemsKey = JSON.stringify(orderItems);

  // WSRetail prices the cart (packs, offer, coupon, prepaid, shipping) so
  // the totals shown are the ones the order will be saved with. An older
  // backend without the quote endpoint just leaves the cart's own sums.
  useEffect(() => {
    if (!hydrated || lines.length === 0) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      api
        .quote({ items: JSON.parse(itemsKey), coupon_code: coupon || undefined, payment_method: method, phone: form.phone.trim() || undefined })
        .then((q) => {
          if (cancelled) return;
          setQuote(q);
          if (coupon && q.coupon_error) {
            setCouponError(q.coupon_error);
            setCoupon('');
          }
        })
        .catch(() => {
          if (!cancelled) setQuote(null);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // form.phone is read for the once-per-customer coupon check but doesn't re-trigger a quote on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, itemsKey, coupon, method, lines.length]);

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    setCouponError('');
    setCoupon(code);
  };

  // Fill the form once from a signed-in customer's saved profile.
  useEffect(() => {
    if (!customer || prefilled) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time prefill from the loaded profile
    setForm((f) => ({
      ...f,
      name: f.name || customer.name || '',
      phone: f.phone || customer.phone || '',
      email: f.email || customer.email || '',
      address: f.address || customer.address || '',
      city: f.city || customer.city || '',
    }));
    setPrefilled(true);
  }, [customer, prefilled]);

  // The store's payment options: public on newer backends; an older one
  // needs a customer token, so guests there see Cash on Delivery only.
  useEffect(() => {
    let cancelled = false;
    api
      .publicPaymentMethods()
      .catch(() => (customer ? api.paymentMethods() : Promise.reject()))
      .then((list) => {
        if (cancelled || !list.length) return;
        setMethods(list);
        setMethod((current) => (list.some((m) => m.name === current) ? current : list[0].name));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [customer]);

  // Once per visit to checkout, after the saved cart has loaded.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (!hydrated || checkoutTracked.current || lines.length === 0) return;
    checkoutTracked.current = true;
    trackInitiateCheckout(toTrackItems(lines));
  }, [hydrated, lines]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    // Couriers here need a reachable mobile number; catch typos before the
    // order exists rather than on the confirmation call.
    // The number is sent as typed: WSRetail matches returning shoppers by
    // their phone exactly, so reformatting it could split one customer in two.
    const phone = form.phone.trim();
    if (!customer && !normalizePhone(phone)) {
      setError('Please enter a valid mobile number, e.g. 03001234567 or +923001234567.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const details = {
        name: form.name.trim(),
        phone,
        email: form.email.trim() || undefined,
        address: form.address.trim(),
        address_2: form.address_2.trim() || undefined,
        city: form.city.trim(),
        state: form.state.trim() || undefined,
      };

      // A first-time shopper is connected (no password) right here; their
      // details create or match their customer record in the store.
      if (!customer) {
        const { token, customer: c } = await connect(details);
        login(token, c);
      }

      const eventId = newEventId();
      const purchased = toTrackItems(lines);
      if (upsell && upsellOn) {
        purchased.push({ id: contentId(upsell.product_id), name: upsell.name, price: upsell.price, quantity: 1 });
      }
      const order = await api.placeOrder({
        sale_date: new Date().toLocaleDateString('en-CA'),
        payment_method: method,
        notes: form.notes.trim() || undefined,
        shipping_address: {
          name: details.name,
          phone: details.phone,
          address_1: details.address,
          address_2: details.address_2,
          city: details.city,
          state: details.state,
        },
        items: orderItems,
        coupon_code: coupon || undefined,
        tracking: { event_id: eventId, event_source_url: window.location.href, ...metaBrowserIds() },
      });
      trackPurchase(
        { id: order.invoice_no || String(order.id), total: Number(order.total_amount), shipping: Number(order.shipping_cost) },
        purchased,
        eventId
      );
      clear();
      router.push(`/orders/${order.id}?placed=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place the order. Please try again.');
      setSubmitting(false);
    }
  };

  if (!hydrated || authLoading) return null;

  if (lines.length === 0) {
    return (
      <>
        <PageHeader title="Checkout" crumbs={[{ label: 'Cart', href: '/cart' }, { label: 'Checkout' }]} />
        <Container className="py-10">
          <EmptyState
            title="Your cart is empty"
            text="Add some products before checking out."
            action={{ label: 'Return to shop', href: '/shop' }}
          />
        </Container>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Checkout" crumbs={[{ label: 'Cart', href: '/cart' }, { label: 'Checkout' }]} />
      <Container className="py-10">
        {!customer && (
          <p className="mb-6 rounded-md border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
            Ordered with us before?{' '}
            <Link href="/login?next=/checkout" className="font-medium text-accent hover:underline">
              Sign in with your phone number
            </Link>{' '}
            to fill in your details.
          </p>
        )}

        <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[1fr_420px]">
          <section>
            <h2 className="mb-5 text-lg font-bold uppercase tracking-wide">Billing &amp; shipping details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required>
                <input required autoComplete="name" value={form.name} onChange={set('name')} className={inputClass} />
              </Field>
              <Field label="Phone" required>
                <input
                  required
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="03XXXXXXXXX"
                  value={form.phone}
                  onChange={set('phone')}
                  readOnly={!!customer}
                  className={`${inputClass} ${customer ? 'bg-gray-50 text-gray-500' : ''}`}
                />
              </Field>
              <Field label="Email address" className="sm:col-span-2">
                <input type="email" autoComplete="email" value={form.email} onChange={set('email')} className={inputClass} />
              </Field>
              <Field label="Street address" required className="sm:col-span-2">
                <input
                  required
                  autoComplete="address-line1"
                  placeholder="House number and street name"
                  value={form.address}
                  onChange={set('address')}
                  className={inputClass}
                />
              </Field>
              <Field label="Apartment, suite, area (optional)" className="sm:col-span-2">
                <input autoComplete="address-line2" value={form.address_2} onChange={set('address_2')} className={inputClass} />
              </Field>
              <Field label="Town / City" required>
                <input
                  required
                  autoComplete="address-level2"
                  list={options.city_suggestions_enabled ? 'checkout-cities' : undefined}
                  value={form.city}
                  onChange={set('city')}
                  className={inputClass}
                />
                {options.city_suggestions_enabled && (
                  <datalist id="checkout-cities">
                    {PAKISTAN_CITIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                )}
              </Field>
              <Field label="State / Province">
                <input autoComplete="address-level1" value={form.state} onChange={set('state')} className={inputClass} />
              </Field>
              <Field label="Order notes (optional)" className="sm:col-span-2">
                <textarea
                  rows={3}
                  placeholder="Notes about your order, e.g. special notes for delivery."
                  value={form.notes}
                  onChange={set('notes')}
                  className={inputClass}
                />
              </Field>
            </div>
          </section>

          <aside className="h-fit rounded-lg border-2 border-gray-200 p-6">
            <h2 className="mb-4 text-lg font-bold uppercase tracking-wide">Your order</h2>
            <div className="flex justify-between border-b border-gray-200 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
              <span>Product</span>
              <span>Subtotal</span>
            </div>
            <ul className="divide-y divide-gray-100 text-sm">
              {lines.map(({ product, quantity, variant }) => (
                <li key={`${product.id}:${variant?.id ?? 0}`} className="flex justify-between gap-4 py-3">
                  <span className="text-gray-700">
                    {product.name}
                    {variant && <span className="text-gray-500"> ({variant.label})</span>}{' '}
                    <span className="font-semibold text-gray-900">× {quantity}</span>
                  </span>
                  <span className="whitespace-nowrap font-medium">{formatPrice(linePrice({ product, variant, quantity }) * quantity)}</span>
                </li>
              ))}
            </ul>
            {upsell && (
              <label
                className={`mt-1 flex cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed p-3 text-sm ${
                  upsellOn ? 'border-accent bg-accent/5' : 'border-gray-300'
                }`}
              >
                <input type="checkbox" checked={upsellOn} onChange={(e) => setUpsellOn(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
                {upsell.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- small backend-hosted thumbnail
                  <img src={imageUrl(upsell.image) ?? ''} alt="" className="h-12 w-12 rounded object-cover" />
                )}
                <span className="flex-1">
                  <span className="block font-semibold text-gray-900">{upsell.headline}</span>
                  <span className="text-gray-700">{upsell.name}</span>{' '}
                  <span className="font-bold text-accent">{formatPrice(upsell.price)}</span>
                  {upsell.regular_price > upsell.price && (
                    <s className="ml-1 text-xs text-gray-400">{formatPrice(upsell.regular_price)}</s>
                  )}
                </span>
              </label>
            )}

            {sales.coupons_enabled && (
              <div className="mt-4">
                {coupon && !couponError ? (
                  <p className="flex items-center justify-between rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
                    <span>
                      Coupon <strong>{coupon}</strong> applied
                    </span>
                    <button type="button" onClick={() => setCoupon('')} className="text-xs underline">
                      Remove
                    </button>
                  </p>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applyCoupon();
                        }
                      }}
                      placeholder="Coupon code"
                      aria-label="Coupon code"
                      className={`${inputClass} uppercase`}
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      disabled={!couponInput.trim()}
                      className="rounded-md border border-gray-300 px-4 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                    >
                      Apply
                    </button>
                  </div>
                )}
                {couponError && <p className="mt-1 text-xs text-red-600">{couponError}</p>}
              </div>
            )}

            <div className="mt-3 space-y-2 border-t border-gray-200 py-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Subtotal</span>
                <span className="font-medium">{formatPrice(quote ? quote.sub_total : total)}</span>
              </div>
              {quote?.discount_details.map((d) => (
                <div key={d.type} className="flex justify-between text-green-700">
                  <span>{d.type === 'coupon' ? `Coupon ${d.code}` : `Advance payment discount (${d.percent}%)`}</span>
                  <span className="font-medium">− {formatPrice(d.amount)}</span>
                </div>
              ))}
              <div className="flex justify-between gap-4">
                <span className="text-gray-600">Shipping</span>
                {quote ? (
                  <span className="font-medium">{quote.shipping > 0 ? formatPrice(quote.shipping) : 'Free'}</span>
                ) : (
                  <span className="text-right text-gray-500">Added by the store, shown on your order</span>
                )}
              </div>
            </div>
            <div className="flex justify-between border-t border-gray-200 py-4 text-lg font-bold">
              <span>Total</span>
              <span>{formatPrice(quote ? quote.total : total)}</span>
            </div>

            <fieldset className="space-y-2 rounded-md bg-gray-50 p-4">
              <legend className="sr-only">Payment method</legend>
              {methods.map((m) => (
                <label key={m.id} className="block cursor-pointer">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="radio"
                      name="payment_method"
                      value={m.name}
                      checked={method === m.name}
                      onChange={() => setMethod(m.name)}
                      className="accent-[var(--accent)]"
                    />
                    {m.name}
                    {sales.prepaid_discount?.methods.includes(m.name) && (
                      <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs font-semibold text-green-800">
                        Save {sales.prepaid_discount.percent}%
                      </span>
                    )}
                  </span>
                  {method === m.name && m.description && (
                    <span className="mt-1 block pl-6 text-xs text-gray-500">{m.description}</span>
                  )}
                </label>
              ))}
            </fieldset>

            {error && (
              <div role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full rounded-md bg-accent py-3.5 font-semibold uppercase tracking-wide text-white hover:brightness-110 disabled:opacity-60"
            >
              {submitting ? 'Placing order…' : 'Place order'}
            </button>
            {options.checkout_notes.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-xs text-gray-600">
                {options.checkout_notes.map((note) => (
                  <li key={note}>✓ {note}</li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs leading-5 text-gray-500">
              The store confirms your order, final prices and delivery charges before dispatch.
            </p>
          </aside>
        </form>
      </Container>
    </>
  );
}

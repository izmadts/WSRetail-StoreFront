'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useCart } from '@/lib/cart-context';
import { useWishlist } from '@/lib/wishlist-context';
import { formatPrice, packUnitPrice, productPrice, validPacks } from '@/lib/format';
import { contentId, trackContact } from '@/lib/track';
import { whatsappLink } from '@/lib/whatsapp';
import type { Product, ProductVariant } from '@/lib/types';
import { BagIcon, HeartIcon, WhatsAppIcon } from './icons';

export function AddToCartButton({ product, compact = false }: { product: Product; compact?: boolean }) {
  const { add } = useCart();
  const className = compact
    ? 'inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-medium text-white transition hover:brightness-110'
    : 'inline-flex items-center justify-center gap-2 rounded-md bg-accent px-6 py-3 font-medium text-white transition hover:brightness-110';

  // A variant product needs an option chosen first, on its own page.
  if (product.has_variants) {
    return (
      <Link href={`/${product.slug}`} className={className}>
        Select options
      </Link>
    );
  }

  return (
    <button type="button" onClick={() => add(product, 1)} className={className}>
      <BagIcon width={18} height={18} />
      Add to cart
    </button>
  );
}

export function WishlistButton({ product, withLabel = false }: { product: Product; withLabel?: boolean }) {
  const { has, toggle, hydrated } = useWishlist();
  const active = hydrated && has(product.id);
  return (
    <button
      type="button"
      onClick={() => toggle(product)}
      aria-pressed={active}
      aria-label={active ? 'Remove from wishlist' : 'Add to wishlist'}
      className={
        withLabel
          ? 'inline-flex items-center gap-2 text-sm text-gray-600 hover:text-accent'
          : 'flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-gray-600 shadow-sm transition hover:text-accent'
      }
    >
      <HeartIcon width={18} height={18} fill={active ? 'currentColor' : 'none'} className={active ? 'text-red-500' : ''} />
      {withLabel && (active ? 'In your wishlist' : 'Add to wishlist')}
    </button>
  );
}

/**
 * Attribute groups (Color, Size...) when every variant has the same set of
 * attributes; otherwise null, and the variants are offered by label.
 */
function attributeGroups(variants: ProductVariant[]): { name: string; values: string[] }[] | null {
  if (variants.length === 0) return null;
  const names = Object.keys(variants[0].attributes ?? {});
  if (names.length === 0) return null;
  const same = variants.every((v) => {
    const keys = Object.keys(v.attributes ?? {});
    return keys.length === names.length && names.every((n) => n in v.attributes);
  });
  if (!same) return null;
  return names.map((name) => ({
    name,
    values: variants.map((v) => v.attributes[name]).filter((val, i, all) => val && all.indexOf(val) === i),
  }));
}

function OptionButton({
  selected,
  disabled,
  onClick,
  children,
}: {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`rounded-md border px-4 py-2 text-sm transition ${
        selected
          ? 'border-accent bg-accent text-white'
          : disabled
            ? 'border-gray-200 text-gray-400 line-through'
            : 'border-gray-300 text-gray-800 hover:border-gray-500'
      }`}
    >
      {children}
    </button>
  );
}

export function QuantityAddToCart({
  product,
  variants = [],
  allowBackorders = false,
  whatsappNumber,
  showBuyNow = true,
  buyNowLabel = 'Buy now',
  hideAddToCart = false,
}: {
  product: Product;
  variants?: ProductVariant[];
  allowBackorders?: boolean;
  /** Shows "Order on WhatsApp" when set (Settings > Ecommerce > Marketing). */
  whatsappNumber?: string;
  /** "Buy now" button (Settings > Ecommerce > Store). */
  showBuyNow?: boolean;
  /** Landing pages: their own button text, and Buy now as the only cart button. */
  buyNowLabel?: string;
  hideAddToCart?: boolean;
}) {
  const { add, setDrawerOpen } = useCart();
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const groups = useMemo(() => attributeGroups(variants), [variants]);
  // An attribute with only one value (e.g. the only Size) is chosen up front.
  const [picked, setPicked] = useState<Record<string, string>>(() =>
    Object.fromEntries((groups ?? []).filter((g) => g.values.length === 1).map((g) => [g.name, g.values[0]]))
  );
  const [pickedId, setPickedId] = useState<number | null>(variants.length === 1 ? variants[0].id : null);
  const [error, setError] = useState('');
  const packs = useMemo(() => validPacks(product), [product]);
  const unitPrice = packs.length ? packUnitPrice(product, quantity) : null;

  const needsVariant = product.has_variants;
  const selected: ProductVariant | null = !needsVariant
    ? null
    : groups
      ? (variants.find((v) => groups.every((g) => picked[g.name] === v.attributes[g.name])) ?? null)
      : (variants.find((v) => v.id === pickedId) ?? null);
  const complete = groups ? groups.every((g) => picked[g.name]) : pickedId !== null;
  const unavailableCombo = needsVariant && complete && !selected;
  const blockedByStock = !!selected && !selected.in_stock && !allowBackorders;

  /** False (with a message shown) when the current choice can't be ordered. */
  const ready = () => {
    if (needsVariant && !selected) {
      setError(unavailableCombo ? 'This combination is not available.' : 'Please choose an option first.');
      return false;
    }
    if (blockedByStock) {
      setError('This option is out of stock.');
      return false;
    }
    setError('');
    return true;
  };

  const addSelected = () =>
    add(
      product,
      quantity,
      selected ? { id: selected.id, label: selected.label, price: selected.sale_price, image: selected.image } : undefined
    );

  const onAdd = () => {
    if (!ready()) return;
    addSelected();
    if (!packs.length) setQuantity(1);
  };

  // Straight to checkout: most shoppers here buy one product, cash on delivery.
  const onBuyNow = () => {
    if (!ready()) return;
    addSelected();
    setDrawerOpen(false);
    router.push('/checkout');
  };

  const onWhatsApp = () => {
    if (!whatsappNumber || !ready()) return;
    const price = selected ? selected.sale_price : packUnitPrice(product, quantity);
    const text = [
      'Assalam o Alaikum! I want to order:',
      `${product.name}${selected ? ` (${selected.label})` : ''}`,
      `Quantity: ${quantity}`,
      `Price: ${formatPrice(price * quantity)}`,
      window.location.href.split('#')[0],
    ].join('\n');
    const href = whatsappLink(whatsappNumber, text);
    if (!href) return;
    trackContact('order', {
      id: contentId(product.id, selected?.id),
      name: product.name,
      price,
      quantity,
      category: product.category,
      variant: selected?.label,
    });
    window.open(href, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-5">
      {needsVariant && variants.length > 0 && (
        <div className="space-y-4">
          {groups ? (
            groups.map((g) => (
              <div key={g.name}>
                <p className="mb-2 text-sm font-medium text-gray-800">
                  {g.name}
                  {picked[g.name] && <span className="font-normal text-gray-500">: {picked[g.name]}</span>}
                </p>
                <div className="flex flex-wrap gap-2">
                  {g.values.map((val) => (
                    <OptionButton
                      key={val}
                      selected={picked[g.name] === val}
                      onClick={() => {
                        setPicked((p) => ({ ...p, [g.name]: val }));
                        setError('');
                      }}
                    >
                      {val}
                    </OptionButton>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div>
              <p className="mb-2 text-sm font-medium text-gray-800">Option</p>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => (
                  <OptionButton
                    key={v.id}
                    selected={pickedId === v.id}
                    disabled={!v.in_stock && !allowBackorders}
                    onClick={() => {
                      setPickedId(v.id);
                      setError('');
                    }}
                  >
                    {v.label}
                  </OptionButton>
                ))}
              </div>
            </div>
          )}

          {selected && (
            <p className="text-sm">
              <span className="text-lg font-bold text-accent">{formatPrice(selected.sale_price)}</span>
              <span
                className={`ml-3 font-medium ${selected.in_stock ? 'text-green-700' : allowBackorders ? 'text-amber-700' : 'text-red-600'}`}
              >
                {selected.in_stock ? 'In stock' : allowBackorders ? 'Out of stock – available on backorder' : 'Out of stock'}
              </span>
            </p>
          )}
          {unavailableCombo && <p className="text-sm text-red-600">This combination is not available.</p>}
        </div>
      )}

      {packs.length > 0 && (
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium text-gray-800">Choose your pack</legend>
          {[{ qty: 1, price: productPrice(product), label: null }, ...packs].map((pack) => {
            const save = productPrice(product) * pack.qty - pack.price;
            const active = quantity === pack.qty;
            return (
              <label
                key={pack.qty}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border-2 px-4 py-3 text-sm transition ${
                  active ? 'border-accent bg-accent/5' : 'border-gray-200 hover:border-gray-400'
                }`}
              >
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name={`pack-${product.id}`}
                    checked={active}
                    onChange={() => setQuantity(pack.qty)}
                    className="accent-[var(--accent)]"
                  />
                  <span>
                    <span className="font-semibold text-gray-900">
                      Buy {pack.qty}
                    </span>
                    {pack.label && <span className="block text-xs text-gray-500">{pack.label}</span>}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block font-bold text-gray-900">{formatPrice(pack.price)}</span>
                  {save > 0 && <span className="block text-xs font-semibold text-green-700">Save {formatPrice(save)}</span>}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-md border border-gray-300">
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="h-12 w-11 text-lg text-gray-600 hover:bg-gray-100"
          >
            −
          </button>
          <input
            type="number"
            min={1}
            value={quantity}
            aria-label="Quantity"
            onChange={(e) => setQuantity(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
            className="h-12 w-14 border-x border-gray-300 text-center text-sm [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => setQuantity((q) => q + 1)}
            className="h-12 w-11 text-lg text-gray-600 hover:bg-gray-100"
          >
            +
          </button>
        </div>
        {!hideAddToCart && (
          <button
            type="button"
            onClick={onAdd}
            disabled={blockedByStock || unavailableCombo}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-md bg-accent px-8 font-medium text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
          >
            <BagIcon width={18} height={18} />
            Add to cart
          </button>
        )}
        {unitPrice !== null && (
          <span className="text-sm text-gray-600">
            Total <span className="font-bold text-gray-900">{formatPrice(unitPrice * quantity)}</span>
          </span>
        )}
      </div>
      {(showBuyNow || hideAddToCart) && (
        <button
          type="button"
          onClick={onBuyNow}
          disabled={blockedByStock || unavailableCombo}
          className="flex h-12 w-full items-center justify-center rounded-md bg-gray-900 px-8 font-semibold uppercase tracking-wide text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {buyNowLabel}
        </button>
      )}
      {whatsappNumber && (
        <button
          type="button"
          onClick={onWhatsApp}
          disabled={blockedByStock || unavailableCombo}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-md border-2 border-[#25D366] px-8 font-semibold text-[#128C7E] transition hover:bg-[#25D366]/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <WhatsAppIcon width={20} height={20} />
          Order on WhatsApp
        </button>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

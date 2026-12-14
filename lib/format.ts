import type { Category, PackOffer, Product } from './types';

const priceFormatter = new Intl.NumberFormat('en-PK', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatPrice(amount: number): string {
  return `Rs. ${priceFormatter.format(amount)}`;
}

export function productPrice(p: Pick<Product, 'price' | 'sale_price'>): number {
  return Number(p.price ?? p.sale_price ?? 0);
}

/**
 * The struck-through "was" price and the percentage saved, when the store
 * set a compare-at price above the current one. Null otherwise.
 */
export function productDiscount(
  p: Pick<Product, 'price' | 'sale_price' | 'compare_at_price'>
): { compareAt: number; percent: number } | null {
  const price = productPrice(p);
  const compareAt = Number(p.compare_at_price ?? 0);
  if (!compareAt || price <= 0 || compareAt <= price) return null;
  return { compareAt, percent: Math.round(((compareAt - price) / compareAt) * 100) };
}

/**
 * What the cart and wishlist keep (in localStorage) and what server pages
 * pass to client buttons: no descriptions or gallery, which would only
 * bloat every product card's payload.
 */
export function toCartProduct(p: Product): Product {
  return {
    id: p.id,
    code: p.code,
    name: p.name,
    slug: p.slug,
    category_id: p.category_id,
    category: p.category,
    description: null,
    unit: p.unit,
    price: productPrice(p),
    current_stock: p.current_stock,
    in_stock: p.in_stock,
    has_variants: p.has_variants,
    image: p.image,
    // Kept so the cart can price packs the way WSRetail will.
    pack_offers: p.pack_offers?.length ? p.pack_offers : undefined,
  };
}

/**
 * Offers that are really cheaper per unit than buying singly, smallest
 * first (the backend applies the same filter).
 */
export function validPacks(p: Pick<Product, 'price' | 'sale_price' | 'has_variants' | 'pack_offers'>): PackOffer[] {
  if (p.has_variants || !p.pack_offers?.length) return [];
  const unit = productPrice(p);
  return p.pack_offers
    .filter((o) => o.qty >= 2 && o.price > 0 && o.price / o.qty < unit)
    .sort((a, b) => a.qty - b.qty);
}

/** Unit price for `quantity` units: the biggest pack that fits sets it (mirrors WSRetail's ProductStorePage::priceFor). */
export function packUnitPrice(p: Pick<Product, 'price' | 'sale_price' | 'has_variants' | 'pack_offers'>, quantity: number): number {
  const pack = validPacks(p).filter((o) => o.qty <= quantity).pop();
  return pack ? Math.round((pack.price / pack.qty) * 100) / 100 : productPrice(p);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * The Customer API returns categories as {id, name} only, so URL slugs are
 * derived from the name. Two categories whose names slugify the same get
 * the id appended to keep every URL unique.
 */
export function withCategorySlugs(categories: Category[]): (Category & { slug: string })[] {
  const counts = new Map<string, number>();
  for (const c of categories) {
    const s = slugify(c.name) || `category-${c.id}`;
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  return categories.map((c) => {
    const s = slugify(c.name) || `category-${c.id}`;
    return { ...c, slug: (counts.get(s) ?? 0) > 1 ? `${s}-${c.id}` : s };
  });
}

/**
 * Product descriptions are HTML written in WSRetail's admin or imported
 * from WooCommerce. Strip what could run script before rendering it; the
 * remaining markup is the store's own formatting.
 */
export function sanitizeHtml(html: string | null | undefined): string {
  return (html ?? '')
    // paired tags with their content, then any stray opening/closing tag
    .replace(/<(script|style|iframe|object|embed|noscript|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\/?(script|style|iframe|object|embed|noscript|template|form|link|meta|base)\b[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '$1="#"');
}

/** Plain text, or simple text with line breaks, shown as paragraphs. */
export function looksLikeHtml(text: string | null | undefined): boolean {
  return /<\/?[a-z][\s\S]*>/i.test(text ?? '');
}

/** Only same-site paths are accepted as a post-login destination. */
export function safeNext(next: string | null | undefined, fallback = '/account'): string {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : fallback;
}

export function stripHtml(html: string | null | undefined): string {
  return (html ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

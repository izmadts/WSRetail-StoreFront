/**
 * Server-only catalog access (imported by server components only - it
 * reads WSRETAIL_* env vars that must never reach the browser).
 *
 * WSRetail exposes the catalog and store appearance publicly at
 * /public/products, /public/categories and /appearance. A backend that
 * doesn't have those routes yet answers 404; then:
 *  - appearance falls back to built-in defaults, and
 *  - the catalog falls back to the token-protected /products and
 *    /categories, using one server-held "guest" customer token, but only
 *    if WSRETAIL_GUEST_PHONE is set (connecting creates or matches a real
 *    Customer record in WSRetail, so it is opt-in). Otherwise the catalog
 *    is empty and pages say the store is unavailable.
 * Catalog data is not per-customer (the API is retail-only), so a shared
 * token returns exactly what any shopper would see.
 */
import { API_BASE, STORE_NAME_FALLBACK } from './config';
import { withCategorySlugs } from './format';
import type { Appearance, Category, CategoryWithSlug, LandingPage, Product, StorePolicy } from './types';

const REVALIDATE_SECONDS = 60;

const DEFAULT_APPEARANCE: Appearance = {
  brand_name: STORE_NAME_FALLBACK,
  footer_text: '',
  logo_url: null,
  hero: { image_url: null, title: '', subtitle: '', cta_text: '', cta_url: '' },
  nav_links: [],
  section_colors: {
    header_bg: '#ffffff',
    hero_bg: '#111827',
    hero_text: '#ffffff',
    accent: '#16a34a',
    footer_bg: '#111827',
  },
  guest_browsing_enabled: true,
  allow_backorders: false,
  marketing: {
    meta_pixel_id: '',
    ga4_measurement_id: '',
    google_ads_id: '',
    google_ads_purchase_label: '',
    tiktok_pixel_id: '',
    whatsapp_number: '',
    whatsapp_message: '',
    whatsapp_order_enabled: false,
    currency: 'PKR',
  },
  // Same as the backend's defaults, used when an older backend doesn't send them.
  storefront_options: {
    buy_now_enabled: true,
    city_suggestions_enabled: true,
    checkout_notes: ['Pay cash when your parcel arrives', 'We call or WhatsApp you to confirm before dispatch'],
  },
  // Off until a backend that has Sprint 2 says otherwise.
  sales: { reviews_enabled: false, reviews_buyers_only: false, coupons_enabled: false, prepaid_discount: null, upsell: null },
  // Off unless a backend with Settings > Ecommerce > Coming Soon turns it on.
  coming_soon: {
    enabled: false,
    title: '',
    message: '',
    secondary_text: '',
    launch_at: null,
    signups_enabled: false,
    image_url: null,
    video_desktop_url: null,
    video_mobile_url: null,
    preview_key_sha256: '',
  },
  policies: [],
};

class NotFoundError extends Error {}

async function getJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...(init.headers as Record<string, string> | undefined) },
    next: { revalidate: REVALIDATE_SECONDS },
  });
  if (res.status === 404) throw new NotFoundError(path);
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) {
    throw new Error(`${path}: ${body.message || res.status}`);
  }
  return body.data as T;
}

let guestToken: string | null = null;

async function getGuestToken(): Promise<string | null> {
  if (guestToken) return guestToken;
  const phone = process.env.WSRETAIL_GUEST_PHONE;
  const apiBase = process.env.WSRETAIL_API_URL;
  const key = process.env.WSRETAIL_INTEGRATION_KEY;
  if (!phone || !apiBase || !key) return null;

  const res = await fetch(`${apiBase}/connect`, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Integration-Key': key },
    body: JSON.stringify({
      name: process.env.WSRETAIL_GUEST_NAME || 'Online Store Guest',
      phone,
      device_name: 'storefront-catalog',
    }),
  });
  const body = await res.json().catch(() => ({}));
  guestToken = res.ok && body.success ? (body.data?.token ?? null) : null;
  return guestToken;
}

/** Public route first; token-protected route as the fallback (see above). */
async function getCatalog<T>(publicPath: string, privatePath: string): Promise<T | null> {
  try {
    return await getJson<T>(publicPath);
  } catch (err) {
    if (!(err instanceof NotFoundError)) {
      console.error('[catalog]', err);
      return null;
    }
  }
  const token = await getGuestToken();
  if (!token) return null;
  try {
    return await getJson<T>(privatePath, { headers: { Authorization: `Bearer ${token}` } });
  } catch (err) {
    console.error('[catalog]', err);
    guestToken = null; // expired or revoked - reconnect on the next request
    return null;
  }
}

export async function getAppearance(): Promise<Appearance> {
  try {
    const data = await getJson<Partial<Appearance>>('/appearance');
    return {
      ...DEFAULT_APPEARANCE,
      ...data,
      brand_name: data.brand_name || DEFAULT_APPEARANCE.brand_name,
      hero: { ...DEFAULT_APPEARANCE.hero, ...(data.hero ?? {}) },
      section_colors: { ...DEFAULT_APPEARANCE.section_colors, ...(data.section_colors ?? {}) },
      nav_links: Array.isArray(data.nav_links) ? data.nav_links.filter((l) => l?.label && l?.url) : [],
      marketing: { ...DEFAULT_APPEARANCE.marketing, ...(data.marketing ?? {}) },
      storefront_options: { ...DEFAULT_APPEARANCE.storefront_options, ...(data.storefront_options ?? {}) },
      sales: { ...DEFAULT_APPEARANCE.sales, ...(data.sales ?? {}) },
      coming_soon: { ...DEFAULT_APPEARANCE.coming_soon, ...(data.coming_soon ?? {}) },
      policies: Array.isArray(data.policies) ? data.policies.filter((p) => p?.slug && p?.title) : [],
    };
  } catch (err) {
    if (!(err instanceof NotFoundError)) console.error('[appearance]', err);
    return DEFAULT_APPEARANCE;
  }
}

export interface CatalogResult {
  products: Product[];
  /** false when the backend could not be reached or has no public catalog */
  available: boolean;
}

export async function getProducts(): Promise<CatalogResult> {
  const data = await getCatalog<Product[]>('/public/products', '/products');
  return { products: data ?? [], available: data !== null };
}

export async function getCategories(): Promise<CategoryWithSlug[]> {
  const data = await getCatalog<Category[]>('/public/categories', '/categories');
  return withCategorySlugs(data ?? []);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  // The Customer API has no single-product endpoint; the list is cached
  // (REVALIDATE_SECONDS) so this doesn't refetch per product page.
  const { products } = await getProducts();
  return products.find((p) => p.slug === slug) ?? null;
}

/** An ads landing page (WSRetail Settings > Ecommerce > Landing Pages); null when missing or off. */
export async function getPolicy(slug: string): Promise<StorePolicy | null> {
  try {
    return await getJson<StorePolicy>(`/policies/${encodeURIComponent(slug)}`);
  } catch (err) {
    if (!(err instanceof NotFoundError)) console.error('[policy]', err);
    return null;
  }
}

export async function getLandingPage(slug: string): Promise<LandingPage | null> {
  try {
    return await getJson<LandingPage>(`/public/landing-pages/${encodeURIComponent(slug)}`);
  } catch (err) {
    if (!(err instanceof NotFoundError)) console.error('[landing-page]', err);
    return null;
  }
}

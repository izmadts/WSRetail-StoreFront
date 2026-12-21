export interface Category {
  id: number;
  name: string;
}

export type CategoryWithSlug = Category & { slug: string };

/**
 * Mirrors WSRetail's ProductResource plus the `price` the Customer API's
 * ProductController adds. Fields marked optional are newer additions a
 * not-yet-updated backend may not send.
 */
/** One choosable option of a variant product (e.g. Pink, or Pink / Large). */
export interface ProductVariant {
  id: number;
  label: string;
  sku: string | null;
  sale_price: number;
  current_stock: number;
  in_stock: boolean;
  image: string | null;
  /** Attribute name => value, e.g. { Color: 'Pink' }. May be empty. */
  attributes: Record<string, string>;
}

export interface Product {
  id: number;
  code: string;
  name: string;
  slug: string;
  category_id: number | null;
  category: string | null;
  description: string | null;
  short_description?: string | null;
  brand?: string | null;
  unit: string;
  price: number;
  sale_price?: number;
  /** Optional "was" price, shown struck through when above `price`. */
  compare_at_price?: number | null;
  price_field?: string;
  current_stock: number;
  in_stock?: boolean;
  has_variants: boolean;
  weight?: number | null;
  length?: number | null;
  width?: number | null;
  height?: number | null;
  image: string | null;
  images?: string[];
  /** Active variants, cheapest first. Empty for a plain product. */
  variants?: ProductVariant[];
  /** Product page sections (Settings live on the WSRetail product form); blank = hidden. */
  benefits?: string[];
  ingredients?: string | null;
  how_to_use?: string | null;
  precautions?: string | null;
  urdu_description?: string | null;
  faqs?: Faq[];
  /** "3 for Rs 3900" offers, smallest first; plain products only. */
  pack_offers?: PackOffer[];
  /** Published reviews; sent with catalog listings. */
  rating?: { average: number | null; count: number };
}

export interface Faq {
  q: string;
  a: string;
}

export interface PackOffer {
  qty: number;
  /** Price of the whole pack. */
  price: number;
  label: string | null;
}

export interface Review {
  id: number;
  name: string;
  city: string | null;
  rating: number;
  body: string | null;
  is_verified_buyer: boolean;
  admin_reply: string | null;
  created_at: string | null;
}

export interface ReviewSummary {
  average: number | null;
  count: number;
  breakdown: Record<string, number>;
}

/** WSRetail Settings > Ecommerce > Reviews and > Offers. */
export interface SalesSettings {
  reviews_enabled: boolean;
  reviews_buyers_only: boolean;
  coupons_enabled: boolean;
  prepaid_discount: { percent: number; max: number | null; methods: string[] } | null;
  upsell: {
    product_id: number;
    name: string;
    slug: string;
    image: string | null;
    price: number;
    regular_price: number;
    headline: string;
  } | null;
}

/** Server-priced cart from POST /public/checkout/quote. */
export interface CheckoutQuote {
  items: {
    product_id: number;
    product_variant_id: number | null;
    name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    pack: PackOffer | null;
    upsell: boolean;
  }[];
  sub_total: number;
  discount: number;
  discount_details: (
    | { type: 'coupon'; code: string; amount: number; free_shipping: boolean }
    | { type: 'prepaid'; percent: number; method: string; amount: number }
  )[];
  coupon_code: string | null;
  coupon_error: string | null;
  shipping: number;
  total: number;
}

/** An ads landing page, served at /lp/[slug]. */
export interface LandingPage {
  slug: string;
  title: string;
  headline: string;
  subheadline: string | null;
  hero_image: string | null;
  offer_text: string | null;
  benefits: string[];
  body: string | null;
  cta_text: string;
  show_faqs: boolean;
  show_whatsapp: boolean;
  product: Product | null;
  review_summary: ReviewSummary | null;
  reviews: Review[];
}

export interface NavLink {
  label: string;
  url: string;
}

export interface Appearance {
  brand_name: string;
  footer_text: string;
  logo_url: string | null;
  hero: {
    image_url: string | null;
    title: string;
    subtitle: string;
    cta_text: string;
    cta_url: string;
  };
  nav_links: NavLink[];
  section_colors: {
    header_bg: string;
    hero_bg: string;
    hero_text: string;
    accent: string;
    footer_bg: string;
  };
  guest_browsing_enabled: boolean;
  allow_backorders: boolean;
  marketing: MarketingSettings;
  storefront_options: StorefrontOptions;
  sales: SalesSettings;
  coming_soon: ComingSoonSettings;
  /** Policy pages that have text, for footer links (Settings > Ecommerce > Policies). */
  policies: StorePolicyLink[];
}

export interface StorePolicyLink {
  slug: string;
  title: string;
}

/** GET /policies/{slug}. content is plain text, see lib/policies.ts. */
export interface StorePolicy extends StorePolicyLink {
  content: string;
  /** YYYY-MM-DD the text last changed. */
  updated_at: string | null;
}

/**
 * WSRetail Settings > Ecommerce > Coming Soon. While enabled, proxy.ts shows
 * app/coming-soon to every visitor except one holding the preview key, whose
 * SHA-256 (never the key itself) the backend sends here.
 */
export interface ComingSoonSettings {
  enabled: boolean;
  title: string;
  message: string;
  secondary_text: string;
  /** ISO 8601, or null for no countdown. */
  launch_at: string | null;
  signups_enabled: boolean;
  image_url: string | null;
  video_desktop_url: string | null;
  video_mobile_url: string | null;
  preview_key_sha256: string;
}

/**
 * WSRetail Settings > Ecommerce > Marketing. Public IDs only; blank means
 * that tag or button is off. An older backend doesn't send this at all.
 */
export interface MarketingSettings {
  meta_pixel_id: string;
  ga4_measurement_id: string;
  google_ads_id: string;
  google_ads_purchase_label: string;
  tiktok_pixel_id: string;
  /** Digits with country code, e.g. 923001234567. */
  whatsapp_number: string;
  whatsapp_message: string;
  whatsapp_order_enabled: boolean;
  /** ISO currency code for event values, e.g. PKR. */
  currency: string;
}

export interface PaymentMethod {
  id: number;
  code: string;
  name: string;
  description: string | null;
}

export interface Customer {
  id: number;
  code: string;
  name: string;
  business_name: string | null;
  email: string | null;
  phone: string;
  mobile: string | null;
  address: string | null;
  city: string | null;
  credit_limit: number;
  credit_days: number;
  balance: number;
  is_active: boolean;
  order_count: number;
  customer_group?: { id: number; name: string; price_field: string } | null;
}

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  product_unit: string;
  product_image: string | null;
  product_variant_id?: number | null;
  variant_label?: string | null;
  quantity: number;
  unit_price: number;
  discount: number;
  tax: number;
  total_price: number;
}

export interface ShippingAddress {
  name?: string;
  address_1?: string;
  address_2?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
  phone?: string;
}

export interface Order {
  id: number;
  invoice_no: string;
  sale_date: string;
  payment_term: string;
  payment_method?: string | null;
  source: string;
  status: string;
  status_label: string;
  status_color: string;
  sub_total: number;
  discount: number;
  discount_type: string | null;
  tax: number;
  shipping_cost: number;
  total_amount: number;
  paid_amount: number;
  due_amount: number;
  notes: string | null;
  shipping_address?: ShippingAddress | null;
  items?: OrderItem[];
  /** Current courier booking, once the store has dispatched the order. */
  shipment?: OrderShipment | null;
  created_at: string;
}

export interface OrderShipment {
  courier: string;
  tracking_number: string | null;
  status: string | null;
  delivered_or_returned: boolean;
  booked_at: string | null;
}

/** What the cart keeps about the chosen variant of a line. */
export interface CartVariant {
  id: number;
  label: string;
  price: number;
  image: string | null;
}

export interface CartLine {
  product: Product;
  quantity: number;
  /** Required for a variant product: which option was chosen. */
  variant?: CartVariant;
}

/** Storefront behaviour toggles from Settings > Ecommerce > Store. */
export interface StorefrontOptions {
  buy_now_enabled: boolean;
  city_suggestions_enabled: boolean;
  /** Reassurance lines under the checkout button; empty hides them. */
  checkout_notes: string[];
}

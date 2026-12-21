'use client';

// Ad and analytics tags (Meta Pixel, Google tag for GA4 + Google Ads,
// TikTok Pixel), configured in WSRetail under Settings > Ecommerce >
// Marketing and delivered in appearance.marketing.
//
// Pages call the helpers below (trackViewContent, trackAddToCart...) and
// never talk to fbq/gtag/ttq directly. Events fired before
// components/Analytics.tsx has called initTracking() - a child's effect
// runs before the root layout's - are queued and sent once it has.

import type { MarketingSettings } from './types';

export { contentId } from './content-id';

/** One product line as the tags see it. */
export interface TrackItem {
  /** Same id as the product feed: "<productId>" or "<productId>-<variantId>". */
  id: string;
  name: string;
  price: number;
  quantity: number;
  category?: string | null;
  variant?: string | null;
}

type Fn = (...args: unknown[]) => void;
interface TagWindow {
  fbq?: Fn;
  gtag?: Fn;
  ttq?: { page: Fn; track: Fn };
  dataLayer?: unknown[];
}

let config: MarketingSettings | null = null;
let queue: (() => void)[] = [];

const tagWindow = () => window as unknown as Window & TagWindow;

// IDs are validated by WSRetail too; checked again because they are placed
// inside inline script text.
const VALID = {
  meta: /^\d{5,20}$/,
  ga4: /^G-[A-Z0-9]{4,20}$/,
  ads: /^AW-\d{5,20}$/,
  tiktok: /^[A-Z0-9]{10,40}$/,
};

function inject(code: string | null, src?: string) {
  const s = document.createElement('script');
  s.async = true;
  if (src) s.src = src;
  if (code) s.text = code;
  document.head.appendChild(s);
}

export function initTracking(settings: MarketingSettings) {
  if (config || typeof window === 'undefined') return;
  config = settings;
  const w = tagWindow();

  if (VALID.meta.test(settings.meta_pixel_id)) {
    inject(
      `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};` +
        `if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;` +
        `s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');` +
        `fbq('init','${settings.meta_pixel_id}');`
    );
  }

  const googleIds = [settings.ga4_measurement_id, settings.google_ads_id].filter(
    (id, i) => (i === 0 ? VALID.ga4 : VALID.ads).test(id)
  );
  if (googleIds.length) {
    w.dataLayer = w.dataLayer || [];
    // gtag must push the arguments object itself, not an array.
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
    w.gtag('js', new Date());
    // GA4 records page views itself, including client-side navigation
    // (enhanced measurement "page changes based on browser history").
    googleIds.forEach((id) => w.gtag!('config', id));
    inject(null, `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(googleIds[0])}`);
  }

  if (VALID.tiktok.test(settings.tiktok_pixel_id)) {
    inject(
      `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"];` +
        `ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};` +
        `for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);` +
        `ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};` +
        `ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};` +
        `n=document.createElement("script");n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};` +
        `ttq.load('${settings.tiktok_pixel_id}');}(window,document,'ttq');`
    );
  }

  const pending = queue;
  queue = [];
  pending.forEach((send) => send());
}

/** Runs `send` now if the tags are set up, otherwise once they are. */
function whenReady(send: (c: MarketingSettings, w: Window & TagWindow) => void) {
  if (typeof window === 'undefined') return;
  const run = () => {
    if (!config) return;
    try {
      send(config, tagWindow());
    } catch {
      // A blocked or broken tag must never break the store.
    }
  };
  if (config) run();
  else queue.push(run);
}

const value = (items: TrackItem[]) => Math.round(items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100;

const metaContents = (items: TrackItem[]) => ({
  content_ids: items.map((i) => i.id),
  content_type: 'product',
  contents: items.map((i) => ({ id: i.id, quantity: i.quantity, item_price: i.price })),
  num_items: items.reduce((n, i) => n + i.quantity, 0),
});

const googleItems = (items: TrackItem[]) =>
  items.map((i) => ({
    item_id: i.id,
    item_name: i.name,
    price: i.price,
    quantity: i.quantity,
    ...(i.category ? { item_category: i.category } : {}),
    ...(i.variant ? { item_variant: i.variant } : {}),
  }));

const tiktokContents = (items: TrackItem[]) =>
  items.map((i) => ({ content_id: i.id, content_name: i.name, quantity: i.quantity, price: i.price }));

/** Called on every client-side navigation (GA4 tracks its own). */
export function trackPageView() {
  whenReady((_, w) => {
    w.fbq?.('track', 'PageView');
    w.ttq?.page();
  });
}

export function trackViewContent(item: TrackItem) {
  whenReady((c, w) => {
    const items = [{ ...item, quantity: 1 }];
    w.fbq?.('track', 'ViewContent', { ...metaContents(items), content_name: item.name, value: item.price, currency: c.currency });
    w.gtag?.('event', 'view_item', { currency: c.currency, value: item.price, items: googleItems(items) });
    w.ttq?.track('ViewContent', { contents: tiktokContents(items), content_type: 'product', value: item.price, currency: c.currency });
  });
}

export function trackAddToCart(item: TrackItem) {
  whenReady((c, w) => {
    const items = [item];
    w.fbq?.('track', 'AddToCart', { ...metaContents(items), content_name: item.name, value: value(items), currency: c.currency });
    w.gtag?.('event', 'add_to_cart', { currency: c.currency, value: value(items), items: googleItems(items) });
    w.ttq?.track('AddToCart', { contents: tiktokContents(items), content_type: 'product', value: value(items), currency: c.currency });
  });
}

export function trackInitiateCheckout(items: TrackItem[]) {
  if (!items.length) return;
  whenReady((c, w) => {
    w.fbq?.('track', 'InitiateCheckout', { ...metaContents(items), value: value(items), currency: c.currency });
    w.gtag?.('event', 'begin_checkout', { currency: c.currency, value: value(items), items: googleItems(items) });
    w.ttq?.track('InitiateCheckout', { contents: tiktokContents(items), content_type: 'product', value: value(items), currency: c.currency });
  });
}

/**
 * The order was placed. `eventId` is also sent to WSRetail with the order,
 * which reports the same purchase to Meta from the server; Meta keeps one.
 */
export function trackPurchase(order: { id: string; total: number; shipping: number }, items: TrackItem[], eventId: string) {
  whenReady((c, w) => {
    w.fbq?.('track', 'Purchase', { ...metaContents(items), value: order.total, currency: c.currency }, { eventID: eventId });
    w.gtag?.('event', 'purchase', {
      transaction_id: order.id,
      currency: c.currency,
      value: order.total,
      shipping: order.shipping,
      items: googleItems(items),
    });
    if (VALID.ads.test(c.google_ads_id) && c.google_ads_purchase_label) {
      w.gtag?.('event', 'conversion', {
        send_to: `${c.google_ads_id}/${c.google_ads_purchase_label}`,
        value: order.total,
        currency: c.currency,
        transaction_id: order.id,
      });
    }
    w.ttq?.track(
      'CompletePayment',
      { contents: tiktokContents(items), content_type: 'product', value: order.total, currency: c.currency },
      { event_id: eventId }
    );
  });
}

/** A shopper opened WhatsApp to ask or to order. */
export function trackContact(kind: 'chat' | 'order', item?: TrackItem) {
  whenReady((c, w) => {
    w.fbq?.('track', 'Contact', item ? { content_ids: [item.id], content_name: item.name, value: item.price, currency: c.currency } : {});
    w.gtag?.('event', 'contact', { method: 'whatsapp', type: kind, ...(item ? { items: googleItems([item]) } : {}) });
    w.ttq?.track('Contact', item ? { contents: tiktokContents([item]), value: item.price, currency: c.currency } : {});
  });
}

/**
 * A visitor joined the coming soon waiting list. No phone number or name is
 * sent to the tags; the event only counts the signup.
 */
export function trackLead() {
  whenReady((_, w) => {
    w.fbq?.('track', 'Lead', { content_name: 'Launch waiting list' });
    w.gtag?.('event', 'generate_lead', { method: 'waiting_list' });
    w.ttq?.track('SubmitForm', { content_name: 'Launch waiting list' });
  });
}

/** Meta browser ids for the server-side copy of the purchase. */
export function metaBrowserIds(): { fbp?: string; fbc?: string } {
  if (typeof document === 'undefined') return {};
  const cookie = (name: string) => document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1];
  return { fbp: cookie('_fbp'), fbc: cookie('_fbc') };
}

export function newEventId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

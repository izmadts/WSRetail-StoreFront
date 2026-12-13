import { getAppearance, getProducts } from '@/lib/catalog';
import { imageUrl } from '@/lib/config';
import { productDiscount, productPrice, stripHtml } from '@/lib/format';
import { contentId } from '@/lib/content-id';
import type { Product } from '@/lib/types';

// Product feed for Google Merchant Center and Meta Commerce Manager
// (catalog ads): RSS 2.0 with Google's g: fields, which Meta also accepts.
// Submit <site>/feeds/products.xml as a scheduled feed in both.
// Item ids match the ids sent by the tracking tags (lib/track.ts
// contentId) and by WSRetail's server-side Meta events, so ads can match
// views and purchases to catalog items.

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const revalidate = 3600;

const xml = (value: string | number | null | undefined) =>
  String(value ?? '')
    // Characters XML 1.0 doesn't allow at all.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const money = (amount: number, currency: string) => `${amount.toFixed(2)} ${currency}`;

function tag(name: string, value: string | number | null | undefined): string {
  return value === null || value === undefined || value === '' ? '' : `<${name}>${xml(value)}</${name}>`;
}

function availability(inStock: boolean, allowBackorders: boolean): string {
  if (inStock) return 'in_stock';
  return allowBackorders ? 'backorder' : 'out_of_stock';
}

function items(product: Product, brand: string, currency: string, allowBackorders: boolean): string[] {
  const link = `${SITE_URL}/${product.slug}`;
  const description = (stripHtml(product.description || product.short_description) || product.name).slice(0, 5000);
  const images = [product.image, ...(product.images ?? [])]
    .filter((img, i, all): img is string => !!img && all.indexOf(img) === i)
    .map((img) => imageUrl(img))
    .filter((url): url is string => !!url && /^https?:\/\//.test(url));
  const common = [
    tag('description', description),
    tag('link', link),
    tag('g:brand', product.brand || brand),
    tag('g:condition', 'new'),
    tag('g:identifier_exists', 'no'),
    tag('g:product_type', product.category),
    ...images.slice(1, 11).map((url) => tag('g:additional_image_link', url)),
  ];

  // Each option of a variant product is its own item, grouped together.
  if (product.has_variants && product.variants?.length) {
    return product.variants
      .filter((v) => v.sale_price > 0)
      .map((v) => {
        const image = imageUrl(v.image) || images[0];
        return [
          '<item>',
          tag('g:id', contentId(product.id, v.id)),
          tag('g:item_group_id', String(product.id)),
          tag('title', `${product.name} - ${v.label}`.slice(0, 150)),
          tag('g:image_link', image),
          tag('g:price', money(v.sale_price, currency)),
          tag('g:availability', availability(v.in_stock, allowBackorders)),
          ...common,
          '</item>',
        ].join('');
      });
  }

  const price = productPrice(product);
  if (price <= 0 || !images[0]) return [];
  const discount = productDiscount(product);
  const inStock = product.in_stock ?? product.current_stock > 0;

  return [
    [
      '<item>',
      tag('g:id', contentId(product.id)),
      tag('title', product.name.slice(0, 150)),
      tag('g:image_link', images[0]),
      // With a compare-at price, g:price is the regular price and
      // g:sale_price what the shopper pays - how both platforms show a discount.
      tag('g:price', money(discount ? discount.compareAt : price, currency)),
      discount ? tag('g:sale_price', money(price, currency)) : '',
      tag('g:availability', availability(inStock, allowBackorders)),
      ...common,
      '</item>',
    ].join(''),
  ];
}

export async function GET() {
  const [{ products }, appearance] = await Promise.all([getProducts(), getAppearance()]);
  const currency = appearance.marketing.currency || 'PKR';

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    '<channel>',
    tag('title', appearance.brand_name),
    tag('link', `${SITE_URL}/`),
    tag('description', `Products from ${appearance.brand_name}`),
    ...products.flatMap((p) => items(p, appearance.brand_name, currency, appearance.allow_backorders)),
    '</channel>',
    '</rss>',
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}

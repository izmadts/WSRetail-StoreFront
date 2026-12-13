/**
 * Product id shared by the product feed, the browser tags and WSRetail's
 * server-side Meta events: "<productId>" or "<productId>-<variantId>".
 * Kept out of lib/track.ts so server code (the feed, product pages) can use it.
 */
export function contentId(productId: number, variantId?: number | null): string {
  return variantId ? `${productId}-${variantId}` : String(productId);
}

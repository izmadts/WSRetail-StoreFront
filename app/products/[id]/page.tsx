import { permanentRedirect } from 'next/navigation';
import { getProducts } from '@/lib/catalog';

/**
 * Product pages live at the root (/product-title-slug) so search engines
 * rank one canonical URL. This old /products/[id] path only redirects
 * bookmarks and already-indexed numeric-id links (308, on the server).
 */
export default async function LegacyProductIdRedirect({ params }: PageProps<'/products/[id]'>) {
  const { id } = await params;
  const { products } = await getProducts();
  const product = products.find((p) => p.id === Number(id));
  permanentRedirect(product ? `/${product.slug}` : '/shop');
}

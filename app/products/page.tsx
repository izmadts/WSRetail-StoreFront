import { permanentRedirect } from 'next/navigation';

// The catalog moved to /shop; old links and bookmarks land there.
export default async function LegacyProductsPage({ searchParams }: PageProps<'/products'>) {
  const params = await searchParams;
  const q = Array.isArray(params.search) ? params.search[0] : params.search;
  permanentRedirect(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
}

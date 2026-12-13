import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCategories, getProducts } from '@/lib/catalog';
import ProductListing from '@/components/ProductListing';
import { Container, PageHeader } from '@/components/ui';

export async function generateMetadata({ searchParams }: PageProps<'/shop'>): Promise<Metadata> {
  const { q } = await searchParams;
  const term = Array.isArray(q) ? q[0] : q;
  return { title: term ? `Search results for “${term}”` : 'Shop' };
}

export default async function ShopPage({ searchParams }: PageProps<'/shop'>) {
  const params = await searchParams;

  // The header search's category dropdown submits ?category=<slug>: send
  // it to the category page so there is one URL per category listing.
  const category = Array.isArray(params.category) ? params.category[0] : params.category;
  if (category) {
    const rest = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      const val = Array.isArray(v) ? v[0] : v;
      if (k !== 'category' && val) rest.set(k, val);
    }
    const qs = rest.toString();
    redirect(`/product-category/${encodeURIComponent(category)}${qs ? `?${qs}` : ''}`);
  }

  const [{ products, available }, categories] = await Promise.all([getProducts(), getCategories()]);
  const q = Array.isArray(params.q) ? params.q[0] : params.q;

  return (
    <>
      <PageHeader title={q ? 'Search results' : 'Shop'} crumbs={[{ label: 'Shop' }]} />
      <Container className="py-10">
        <ProductListing
          products={products}
          available={available}
          categories={categories}
          params={params}
          basePath="/shop"
        />
      </Container>
    </>
  );
}

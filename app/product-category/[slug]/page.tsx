import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCategories, getProducts } from '@/lib/catalog';
import ProductListing from '@/components/ProductListing';
import { Container, PageHeader } from '@/components/ui';

// Same /product-category/<slug>/ shape WooCommerce uses, so links to the
// old store's category pages keep working after a migration.

export async function generateMetadata({ params }: PageProps<'/product-category/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const category = (await getCategories()).find((c) => c.slug === slug);
  return { title: category?.name ?? 'Category not found' };
}

export default async function CategoryPage({ params, searchParams }: PageProps<'/product-category/[slug]'>) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const [{ products, available }, categories] = await Promise.all([getProducts(), getCategories()]);
  const category = categories.find((c) => c.slug === slug);

  // Unknown slug: 404, unless the catalog itself is down (then show that).
  if (!category && available) notFound();

  return (
    <>
      <PageHeader
        title={category?.name ?? 'Shop'}
        crumbs={[{ label: 'Shop', href: '/shop' }, { label: category?.name ?? slug }]}
      />
      <Container className="py-10">
        <ProductListing
          products={products}
          available={available}
          categories={categories}
          params={query}
          basePath={`/product-category/${slug}`}
          activeCategory={category}
        />
      </Container>
    </>
  );
}

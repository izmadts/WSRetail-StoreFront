import Link from 'next/link';
import { getAppearance, getCategories, getProducts } from '@/lib/catalog';
import { imageUrl } from '@/lib/config';
import { ProductGrid } from '@/components/ProductCard';
import ProductImage from '@/components/ProductImage';
import { Container, EmptyState, SectionHeading, StoreUnavailable } from '@/components/ui';

export default async function HomePage() {
  const [appearance, categories, { products, available }] = await Promise.all([
    getAppearance(),
    getCategories(),
    getProducts(),
  ]);

  const hero = appearance.hero;
  const heroImage = imageUrl(hero.image_url);

  // Product count + a cover image per category, taken from its products
  // (the Customer API has no category images).
  const categoryCards = categories
    .map((c) => {
      const items = products.filter((p) => p.category_id === c.id);
      return { ...c, count: items.length, cover: items.find((p) => p.image)?.image ?? null, items };
    })
    .filter((c) => c.count > 0);

  // No created/sold dates in the API: the highest ids are the newest.
  const newArrivals = [...products].sort((a, b) => b.id - a.id).slice(0, 10);
  const categoryRows = [...categoryCards].sort((a, b) => b.count - a.count).slice(0, 3);

  return (
    <>
      <section className="relative overflow-hidden bg-hero text-hero-fg">
        {heroImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        {heroImage && <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent" />}
        <Container className="relative flex min-h-[340px] flex-col justify-center py-16 sm:min-h-[440px]">
          <div className="max-w-xl">
            <h1 className={`text-4xl font-black leading-tight tracking-tight sm:text-5xl ${heroImage ? 'text-white' : ''}`}>
              {hero.title || `Welcome to ${appearance.brand_name}`}
            </h1>
            <p className={`mt-4 text-lg ${heroImage ? 'text-white/85' : 'opacity-80'}`}>
              {hero.subtitle || 'Discover our latest products, great prices and delivery to your door.'}
            </p>
            <Link
              href={hero.cta_url || '/shop'}
              className="mt-8 inline-block rounded-md bg-accent px-8 py-3.5 text-sm font-semibold uppercase tracking-wide text-white shadow-lg hover:brightness-110"
            >
              {hero.cta_text || 'Shop now'}
            </Link>
          </div>
        </Container>
      </section>

      <Container className="space-y-16 py-12">
        {!available ? (
          <StoreUnavailable />
        ) : (
          <>
            {categoryCards.length > 0 && (
              <section>
                <SectionHeading title="Shop by category" href="/shop" linkLabel="All products" />
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                  {categoryCards.slice(0, 12).map((c) => (
                    <Link
                      key={c.id}
                      href={`/product-category/${c.slug}`}
                      className="group overflow-hidden rounded-lg border border-gray-200 bg-white text-center transition hover:border-accent hover:shadow-md"
                    >
                      <div className="aspect-square overflow-hidden bg-gray-50">
                        <ProductImage
                          src={c.cover}
                          alt={c.name}
                          className="h-full w-full transition duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="px-2 py-3">
                        <p className="truncate text-sm font-semibold group-hover:text-accent">{c.name}</p>
                        <p className="text-xs text-gray-500">
                          {c.count} {c.count === 1 ? 'product' : 'products'}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {newArrivals.length > 0 ? (
              <section>
                <SectionHeading title="New arrivals" href="/shop?sort=newest" />
                <ProductGrid products={newArrivals} columns={5} />
              </section>
            ) : (
              <EmptyState title="No products yet" text="New products are on their way. Please check back soon." />
            )}

            {categoryRows.map((c) => (
              <section key={c.id}>
                <SectionHeading title={c.name} href={`/product-category/${c.slug}`} />
                <ProductGrid products={c.items.slice(0, 5)} columns={5} />
              </section>
            ))}
          </>
        )}
      </Container>
    </>
  );
}

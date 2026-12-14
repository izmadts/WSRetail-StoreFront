import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAppearance, getCategories, getProductBySlug, getProducts } from '@/lib/catalog';
import { imageUrl } from '@/lib/config';
import { formatPrice, looksLikeHtml, productDiscount, productPrice, sanitizeHtml, stripHtml, toCartProduct } from '@/lib/format';
import { contentId } from '@/lib/content-id';
import type { Product } from '@/lib/types';
import ProductGallery from '@/components/ProductGallery';
import Tabs from '@/components/Tabs';
import { ProductGrid } from '@/components/ProductCard';
import { QuantityAddToCart, WishlistButton } from '@/components/CartButtons';
import { Breadcrumbs, Container, SectionHeading, StoreUnavailable } from '@/components/ui';
import { CheckIcon } from '@/components/icons';
import TrackViewContent from '@/components/TrackViewContent';
import Faqs from '@/components/Faqs';
import Reviews from '@/components/Reviews';
import Stars from '@/components/Stars';

// Canonical product URL: /<product-slug> at the site root. Any static
// top-level route (/shop, /cart, ...) wins over this one, so a product
// whose slug equals such a route name can't be reached here.

export async function generateMetadata({ params }: PageProps<'/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: 'Product not found' };
  const description = stripHtml(product.short_description || product.description).slice(0, 160) || undefined;
  const image = imageUrl(product.image);
  return {
    title: product.name,
    description,
    alternates: { canonical: `/${product.slug}` },
    openGraph: { title: product.name, description, images: image ? [image] : undefined, type: 'website' },
  };
}

function RichText({ text }: { text: string }) {
  if (looksLikeHtml(text)) {
    return <div className="prose-store text-sm leading-7 text-gray-700" dangerouslySetInnerHTML={{ __html: sanitizeHtml(text) }} />;
  }
  return (
    <div className="space-y-3 text-sm leading-7 text-gray-700">
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i} className="whitespace-pre-line">
          {para}
        </p>
      ))}
    </div>
  );
}

function specsFor(product: Product): [string, string][] {
  const rows: [string, string][] = [];
  if (product.brand) rows.push(['Brand', product.brand]);
  rows.push(['SKU', product.code]);
  rows.push(['Unit', product.unit]);
  if (product.weight) rows.push(['Weight', `${product.weight} kg`]);
  const dims = [product.length, product.width, product.height];
  if (dims.some((d) => d)) rows.push(['Dimensions', dims.map((d) => d ?? '–').join(' × ') + ' cm']);
  return rows;
}

export default async function ProductPage({ params }: PageProps<'/[slug]'>) {
  const { slug } = await params;
  const [{ products, available }, categories, appearance] = await Promise.all([
    getProducts(),
    getCategories(),
    getAppearance(),
  ]);

  if (!available) {
    return (
      <Container className="py-16">
        <StoreUnavailable />
      </Container>
    );
  }

  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const category = categories.find((c) => c.id === product.category_id);
  const inStock = product.in_stock ?? product.current_stock > 0;
  const price = productPrice(product);
  const discount = productDiscount(product);
  const currency = appearance.marketing.currency || 'PKR';
  const images = [product.image, ...(product.images ?? [])].filter(
    (img, i, all): img is string => !!img && all.indexOf(img) === i
  );
  const related = products.filter((p) => p.category_id === product.category_id && p.id !== product.id).slice(0, 5);
  const specs = specsFor(product);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.code,
    image: images.map((i) => imageUrl(i)).filter(Boolean),
    description: stripHtml(product.short_description || product.description) || undefined,
    brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
    category: product.category ?? undefined,
    offers: {
      '@type': 'Offer',
      price: price.toFixed(2),
      priceCurrency: currency,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/BackOrder',
    },
  };

  const faqs = product.faqs ?? [];
  const benefits = product.benefits ?? [];
  const reviewsOn = appearance.sales.reviews_enabled;
  const rating = product.rating;
  if (reviewsOn && rating?.count && rating.average !== null) {
    Object.assign(jsonLd, {
      aggregateRating: { '@type': 'AggregateRating', ratingValue: rating.average, reviewCount: rating.count },
    });
  }

  const tabs = [
    product.description
      ? { id: 'description', label: 'Description', content: <RichText text={product.description} /> }
      : null,
    benefits.length
      ? {
          id: 'benefits',
          label: 'Benefits',
          content: (
            <ul className="space-y-2 text-sm text-gray-700">
              {benefits.map((b) => (
                <li key={b} className="flex gap-2">
                  <CheckIcon width={18} height={18} className="mt-0.5 shrink-0 text-accent" />
                  {b}
                </li>
              ))}
            </ul>
          ),
        }
      : null,
    product.ingredients ? { id: 'ingredients', label: 'Ingredients', content: <RichText text={product.ingredients} /> } : null,
    product.how_to_use ? { id: 'how-to-use', label: 'How to use', content: <RichText text={product.how_to_use} /> } : null,
    product.precautions ? { id: 'precautions', label: 'Precautions', content: <RichText text={product.precautions} /> } : null,
    product.urdu_description
      ? {
          id: 'urdu',
          label: 'اردو',
          content: (
            <div dir="rtl" lang="ur" className="text-right text-base leading-9">
              <RichText text={product.urdu_description} />
            </div>
          ),
        }
      : null,
    faqs.length ? { id: 'faq', label: 'FAQ', content: <Faqs faqs={faqs} /> } : null,
    reviewsOn
      ? {
          id: 'reviews',
          label: `Reviews${rating?.count ? ` (${rating.count})` : ''}`,
          content: <Reviews productId={product.id} buyersOnly={appearance.sales.reviews_buyers_only} />,
        }
      : null,
    {
      id: 'info',
      label: 'Additional information',
      content: (
        <table className="w-full max-w-xl text-sm">
          <tbody>
            {specs.map(([k, v]) => (
              <tr key={k} className="border-b border-gray-100">
                <th className="w-40 py-2.5 pr-4 text-left font-medium text-gray-800">{k}</th>
                <td className="py-2.5 text-gray-600">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ),
    },
  ].filter((t): t is { id: string; label: string; content: React.ReactElement } => t !== null);

  return (
    <Container className="py-8">
      <TrackViewContent item={{ id: contentId(product.id), name: product.name, price, category: product.category }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <Breadcrumbs
        items={[
          { label: 'Shop', href: '/shop' },
          ...(category ? [{ label: category.name, href: `/product-category/${category.slug}` }] : []),
          { label: product.name },
        ]}
      />

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <ProductGallery images={images} name={product.name} />

        <div>
          <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{product.name}</h1>
          {reviewsOn && rating?.count && rating.average !== null ? (
            <p className="mt-2 flex items-center gap-2 text-sm text-gray-600">
              <Stars rating={rating.average} />
              <span>
                {rating.average.toFixed(1)} · {rating.count} review{rating.count === 1 ? '' : 's'}
              </span>
            </p>
          ) : null}
          <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-3xl font-bold text-accent">
            <span>
              {product.has_variants && <span className="mr-2 text-base font-normal text-gray-500">From</span>}
              {formatPrice(price)}
              <span className="ml-2 text-sm font-normal text-gray-500">/ {product.unit}</span>
            </span>
            {discount && (
              <>
                <s className="text-lg font-normal text-gray-400">{formatPrice(discount.compareAt)}</s>
                <span className="rounded bg-red-600 px-2 py-0.5 text-sm font-semibold text-white">{discount.percent}% OFF</span>
              </>
            )}
          </p>

          <p className={`mt-3 inline-flex items-center gap-1.5 text-sm font-medium ${inStock ? 'text-green-700' : 'text-amber-700'}`}>
            {inStock ? (
              <>
                <CheckIcon width={16} height={16} /> In stock
              </>
            ) : (
              'Out of stock – available on backorder'
            )}
          </p>

          {product.short_description && (
            <div className="mt-5 border-t border-gray-100 pt-5">
              <RichText text={product.short_description} />
            </div>
          )}

          <div className="mt-6 border-t border-gray-100 pt-6">
            <QuantityAddToCart
              product={toCartProduct(product)}
              variants={product.variants ?? []}
              allowBackorders={appearance.allow_backorders}
              whatsappNumber={appearance.marketing.whatsapp_order_enabled ? appearance.marketing.whatsapp_number : undefined}
              showBuyNow={appearance.storefront_options.buy_now_enabled}
            />
            <div className="mt-4">
              <WishlistButton product={toCartProduct(product)} withLabel />
            </div>
          </div>

          <dl className="mt-6 space-y-1.5 border-t border-gray-100 pt-5 text-sm">
            <div className="flex gap-2">
              <dt className="text-gray-500">SKU:</dt>
              <dd className="text-gray-800">{product.code}</dd>
            </div>
            {category && (
              <div className="flex gap-2">
                <dt className="text-gray-500">Category:</dt>
                <dd>
                  <Link href={`/product-category/${category.slug}`} className="text-gray-800 hover:text-accent">
                    {category.name}
                  </Link>
                </dd>
              </div>
            )}
            {product.brand && (
              <div className="flex gap-2">
                <dt className="text-gray-500">Brand:</dt>
                <dd className="text-gray-800">{product.brand}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      <div className="mt-14">
        <Tabs tabs={tabs} />
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <SectionHeading title="Related products" href={category ? `/product-category/${category.slug}` : undefined} />
          <ProductGrid products={related} columns={5} />
        </section>
      )}
    </Container>
  );
}

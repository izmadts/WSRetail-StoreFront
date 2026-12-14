import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAppearance, getLandingPage } from '@/lib/catalog';
import { imageUrl } from '@/lib/config';
import { contentId } from '@/lib/content-id';
import { formatPrice, productDiscount, productPrice, toCartProduct } from '@/lib/format';
import { QuantityAddToCart } from '@/components/CartButtons';
import { Container } from '@/components/ui';
import { CheckIcon } from '@/components/icons';
import Faqs from '@/components/Faqs';
import Stars from '@/components/Stars';
import { ReviewList, ReviewSummaryBlock } from '@/components/Reviews';
import TrackViewContent from '@/components/TrackViewContent';

/**
 * Ad landing pages (WSRetail Settings > Ecommerce > Landing Pages): one
 * product, one offer, one button - and kept out of search results, since
 * they exist for paid traffic.
 */
export async function generateMetadata({ params }: PageProps<'/lp/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const page = await getLandingPage(slug);
  if (!page) return { title: 'Page not found', robots: { index: false } };
  const image = imageUrl(page.hero_image || page.product?.image);
  return {
    title: page.title,
    description: page.subheadline || page.headline,
    robots: { index: false, follow: false },
    openGraph: { title: page.headline, description: page.subheadline ?? undefined, images: image ? [image] : undefined },
  };
}

export default async function LandingPageRoute({ params }: PageProps<'/lp/[slug]'>) {
  const { slug } = await params;
  const [page, appearance] = await Promise.all([getLandingPage(slug), getAppearance()]);
  if (!page || !page.product) notFound();

  const product = page.product;
  const price = productPrice(product);
  const discount = productDiscount(product);
  const hero = imageUrl(page.hero_image || product.image);
  const benefits = page.benefits.length ? page.benefits : (product.benefits ?? []);
  const faqs = page.show_faqs ? (product.faqs ?? []) : [];
  const whatsapp =
    page.show_whatsapp && appearance.marketing.whatsapp_order_enabled ? appearance.marketing.whatsapp_number : undefined;
  const summary = page.review_summary;

  return (
    <div className="pb-24 lg:pb-0">
      <TrackViewContent item={{ id: contentId(product.id), name: product.name, price, category: product.category }} />
      {page.offer_text && (
        <p className="bg-accent px-4 py-2 text-center text-sm font-semibold text-white">{page.offer_text}</p>
      )}

      <Container className="py-8 lg:py-12">
        <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
          {hero && (
            // eslint-disable-next-line @next/next/no-img-element -- backend-hosted banner, any size
            <img src={hero} alt={product.name} className="w-full rounded-xl object-cover shadow-sm" />
          )}

          <div id="order" className="scroll-mt-20">
            <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{page.headline}</h1>
            {page.subheadline && <p className="mt-3 text-lg text-gray-600">{page.subheadline}</p>}
            {summary?.count && summary.average !== null ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                <Stars rating={summary.average} />
                {summary.average.toFixed(1)} · {summary.count} customer review{summary.count === 1 ? '' : 's'}
              </p>
            ) : null}

            <p className="mt-5 flex flex-wrap items-baseline gap-3 text-3xl font-bold text-accent">
              {product.has_variants && <span className="text-base font-normal text-gray-500">From</span>}
              {formatPrice(price)}
              {discount && (
                <>
                  <s className="text-lg font-normal text-gray-400">{formatPrice(discount.compareAt)}</s>
                  <span className="rounded bg-red-600 px-2 py-0.5 text-sm font-semibold text-white">{discount.percent}% OFF</span>
                </>
              )}
            </p>

            {benefits.length > 0 && (
              <ul className="mt-5 space-y-2">
                {benefits.map((b) => (
                  <li key={b} className="flex gap-2 text-gray-800">
                    <CheckIcon width={20} height={20} className="mt-0.5 shrink-0 text-accent" />
                    {b}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6">
              <QuantityAddToCart
                product={toCartProduct(product)}
                variants={product.variants ?? []}
                allowBackorders={appearance.allow_backorders}
                whatsappNumber={whatsapp}
                hideAddToCart
                buyNowLabel={page.cta_text}
              />
            </div>
            {appearance.storefront_options.checkout_notes.length > 0 && (
              <ul className="mt-4 space-y-1 text-sm text-gray-600">
                {appearance.storefront_options.checkout_notes.map((n) => (
                  <li key={n}>✓ {n}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {page.body && (
          <section className="mx-auto mt-12 max-w-3xl space-y-3 text-base leading-8 text-gray-700">
            {page.body.split(/\n{2,}/).map((para, i) => (
              <p key={i} className="whitespace-pre-line">
                {para}
              </p>
            ))}
          </section>
        )}

        {page.reviews.length > 0 && summary && (
          <section className="mx-auto mt-12 max-w-3xl">
            <h2 className="mb-4 text-2xl font-bold">What customers say</h2>
            <ReviewSummaryBlock summary={summary} />
            <div className="mt-4">
              <ReviewList reviews={page.reviews} />
            </div>
          </section>
        )}

        {faqs.length > 0 && (
          <section className="mx-auto mt-12 max-w-3xl">
            <h2 className="mb-4 text-2xl font-bold">Questions</h2>
            <Faqs faqs={faqs} />
          </section>
        )}
      </Container>

      {/* Always-visible order button on phones, where most ad clicks land. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 p-3 backdrop-blur lg:hidden">
        <a
          href="#order"
          className="flex h-12 w-full items-center justify-center rounded-md bg-accent font-semibold uppercase tracking-wide text-white"
        >
          {page.cta_text} · {formatPrice(price)}
        </a>
      </div>
    </div>
  );
}

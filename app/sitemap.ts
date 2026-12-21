import type { MetadataRoute } from 'next';
import { getAppearance, getCategories, getProducts } from '@/lib/catalog';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ products }, categories, { policies }] = await Promise.all([getProducts(), getCategories(), getAppearance()]);
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/shop`, changeFrequency: 'daily', priority: 0.9 },
    ...categories.map((c) => ({
      url: `${SITE_URL}/product-category/${c.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...products.map((p) => ({
      url: `${SITE_URL}/${p.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...policies.map((p) => ({
      url: `${SITE_URL}/${p.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.3,
    })),
  ];
}

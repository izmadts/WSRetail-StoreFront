import { notFound, permanentRedirect } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_WSRETAIL_API_URL || 'http://localhost:8000/api/v1/customer';

async function lookupRedirect(path: string): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE}/redirect?path=${encodeURIComponent(path)}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.data?.new_path ?? null;
  } catch {
    return null;
  }
}

/**
 * Catches old-store product URLs - WooCommerce's default permalink shape is
 * /product/%postname%/, so a visitor following a bookmark or a search
 * result still indexed from before the migration lands here instead of a
 * dead 404. Looks up the matching new product page (captured at import
 * time - see IntegrationImportService::recordRedirect() on the WSRetail
 * side) and issues a real permanent (308) redirect, which is what search
 * engines need to transfer the old URL's ranking to the new one - a
 * client-side redirect would not do that.
 */
export default async function LegacyProductRedirect({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const oldPath = '/product/' + slug.join('/');

  const newPath = await lookupRedirect(oldPath);

  if (!newPath) {
    notFound();
  }

  permanentRedirect(newPath);
}

import type { Metadata } from 'next';
import { getAppearance } from '@/lib/catalog';
import { imageUrl } from '@/lib/config';
import ComingSoonView from '@/components/ComingSoonView';

// proxy.ts rewrites every page here while WSRetail's coming soon mode is on,
// and sends a direct visit back to the shop while it is off. The page itself
// never redirects: its cached settings can lag the proxy's by a few seconds,
// and a redirect here could then bounce between the two.
// Rendered per request (the settings fetch itself is cached for 60 s), so
// turning the mode on never shows a copy built while it was off.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { brand_name, coming_soon } = await getAppearance();
  const title = coming_soon.title || 'Coming soon';
  const image = imageUrl(coming_soon.image_url);
  return {
    title: { absolute: `${brand_name} | ${title}` },
    description: coming_soon.message || undefined,
    openGraph: { title: `${brand_name} | ${title}`, description: coming_soon.message || undefined, images: image ? [image] : undefined },
    // The home page (rewritten here) is what search engines should list, not this address.
    alternates: { canonical: '/' },
  };
}

export default async function ComingSoonPage() {
  const appearance = await getAppearance();

  return (
    <ComingSoonView
      brandName={appearance.brand_name}
      logoUrl={imageUrl(appearance.logo_url)}
      settings={{
        ...appearance.coming_soon,
        title: appearance.coming_soon.title || 'Something new is on its way',
        image_url: imageUrl(appearance.coming_soon.image_url),
        video_desktop_url: imageUrl(appearance.coming_soon.video_desktop_url),
        video_mobile_url: imageUrl(appearance.coming_soon.video_mobile_url),
      }}
      whatsappNumber={appearance.marketing.whatsapp_number}
      footerText={appearance.footer_text}
      policies={appearance.policies}
    />
  );
}

'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { initTracking, trackPageView } from '@/lib/track';
import type { MarketingSettings } from '@/lib/types';

/**
 * Loads the ad/analytics tags set in WSRetail (Settings > Ecommerce >
 * Marketing) and reports a page view on each navigation. Renders nothing;
 * with no IDs set, no script is loaded.
 */
export default function Analytics({ settings }: { settings: MarketingSettings }) {
  const pathname = usePathname();

  useEffect(() => {
    initTracking(settings);
  }, [settings]);

  useEffect(() => {
    trackPageView();
  }, [pathname]);

  return null;
}

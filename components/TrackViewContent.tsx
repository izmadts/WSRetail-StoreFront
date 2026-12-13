'use client';

import { useEffect } from 'react';
import { trackViewContent, type TrackItem } from '@/lib/track';

/** Reports a product page view to the ad/analytics tags. Renders nothing. */
export default function TrackViewContent({ item }: { item: Omit<TrackItem, 'quantity'> }) {
  const { id, name, price, category } = item;
  useEffect(() => {
    trackViewContent({ id, name, price, category, quantity: 1 });
  }, [id, name, price, category]);
  return null;
}

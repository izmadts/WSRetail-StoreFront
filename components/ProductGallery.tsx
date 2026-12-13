'use client';

import { useState } from 'react';
import ProductImage from './ProductImage';

export default function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? null;

  return (
    <div className="space-y-3">
      <div className="aspect-square overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
        <ProductImage src={current} alt={name} loading="eager" className="h-full w-full" />
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {images.map((img, i) => (
            <button
              key={`${img}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === active}
              className={`aspect-square overflow-hidden rounded-md border-2 ${i === active ? 'border-accent' : 'border-transparent hover:border-gray-300'}`}
            >
              <ProductImage src={img} alt="" className="h-full w-full" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

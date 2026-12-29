'use client';

import { useState } from 'react';
import { CATEGORY_META, type Product } from '@/lib/types';

interface ProductImageProps {
  product: Pick<Product, 'name' | 'image_url' | 'category'>;
  className?: string;
}

export function ProductImage({ product, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!product.image_url || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#FBF8F1] text-[#4C1D4F]/70 ${className}`}
      >
        <span className="text-4xl" aria-hidden="true">
          {CATEGORY_META[product.category]?.emoji ?? '🎁'}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={product.image_url}
      alt={product.name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover w-full h-full ${className}`}
    />
  );
}

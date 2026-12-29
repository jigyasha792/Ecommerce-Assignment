'use client';

import { ShoppingBag, Eye } from 'lucide-react';
import { CATEGORY_META, formatRs, type Product } from '@/lib/types';
import { useCartStore } from '@/store/cart';
import { useToastStore } from '@/store/toast';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  onView?: (product: Product) => void;
}

export function ProductCard({ product, onView }: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);
  const showToast = useToastStore((s) => s.showToast);

  const outOfStock = product.stock <= 0;

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock) return;
    addItem(product, 1);
    showToast(`Added ${product.name} to cart`);
    openCart();
  };

  return (
    <article
      onClick={() => onView?.(product)}
      className={`group bg-white rounded-[28px] overflow-hidden shadow-sm hover:shadow-md transition-all border border-[#4C1D4F]/10 flex flex-col ${
        onView ? 'cursor-pointer' : ''
      }`}
    >
      <div className="relative aspect-square w-full bg-[#FBF8F1] overflow-hidden">
        <ProductImage
          product={product}
          className="transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#4C1D4F] text-[11px] font-semibold shadow-sm">
          <span aria-hidden="true">{CATEGORY_META[product.category].emoji}</span>
          {CATEGORY_META[product.category].label}
        </span>
        {outOfStock && (
          <span className="absolute inset-0 bg-[#4C1D4F]/45 text-white font-bold text-sm flex items-center justify-center">
            Out of stock
          </span>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1 gap-2">
        <h3 className="font-bold text-[#4C1D4F] text-base leading-snug line-clamp-1">
          {product.name}
        </h3>
        <p className="text-xs text-[#4C1D4F]/70 line-clamp-2 flex-1">
          {product.description}
        </p>

        <div className="pt-2 flex items-center justify-between gap-2 mt-auto">
          <div>
            <p className="font-extrabold text-[#4C1D4F] text-base">
              {formatRs(product.price)}
            </p>
            <p className="text-[11px] text-[#4C1D4F]/55">
              {outOfStock ? 'Unavailable' : `${product.stock} in stock`}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {onView && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onView(product);
                }}
                aria-label={`View ${product.name}`}
                className="w-9 h-9 rounded-full bg-[#F1E9CC]/80 text-[#4C1D4F] flex items-center justify-center hover:bg-[#F1E9CC] transition-colors cursor-pointer"
              >
                <Eye className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#4C1D4F] text-white text-xs font-semibold hover:bg-[#38133A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

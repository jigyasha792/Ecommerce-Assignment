'use client';

import { useEffect, useState } from 'react';
import { X, Plus, Minus, ShoppingBag } from 'lucide-react';
import { CATEGORY_META, formatRs, type Product } from '@/lib/types';
import { useCartStore } from '@/store/cart';
import { useToastStore } from '@/store/toast';
import { ProductImage } from './ProductImage';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
}

function ProductModalBody({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const [qty, setQty] = useState(1);
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);
  const showToast = useToastStore((s) => s.showToast);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const maxQty = Math.min(10, Math.max(0, product.stock));
  const outOfStock = maxQty === 0;

  const handleAdd = () => {
    if (outOfStock) return;
    addItem(product, qty);
    showToast(`Added ${qty} × ${product.name} to cart`);
    onClose();
    openCart();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close product details backdrop"
        onClick={onClose}
        className="absolute inset-0 bg-[#4C1D4F]/40 backdrop-blur-[2px] cursor-pointer"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        className="relative z-10 w-full max-w-2xl bg-white rounded-[32px] overflow-hidden shadow-2xl border border-[#4C1D4F]/10 grid grid-cols-1 md:grid-cols-2"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-white/95 text-[#4C1D4F] shadow flex items-center justify-center hover:bg-[#4C1D4F] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="aspect-square bg-[#FBF8F1] w-full overflow-hidden">
          <ProductImage product={product} className="w-full h-full" />
        </div>

        <div className="p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F1E9CC] text-[#4C1D4F] text-xs font-semibold">
              <span aria-hidden="true">
                {CATEGORY_META[product.category].emoji}
              </span>
              {CATEGORY_META[product.category].label}
            </span>
            <h2 className="text-2xl font-extrabold text-[#4C1D4F] leading-tight">
              {product.name}
            </h2>
            <p className="text-2xl font-bold text-[#4C1D4F]">
              {formatRs(product.price)}
            </p>
            <p className="text-sm text-[#4C1D4F]/75 leading-relaxed">
              {product.description}
            </p>
            <p className="text-xs font-medium text-[#4C1D4F]/60">
              {outOfStock
                ? 'Currently out of stock'
                : `${product.stock} available in shop`}
            </p>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#4C1D4F]/10">
            {!outOfStock && (
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#4C1D4F]">
                  Quantity
                </span>
                <div className="inline-flex items-center gap-2 rounded-full bg-[#F1E9CC]/70 px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-7 h-7 rounded-full bg-white text-[#4C1D4F] flex items-center justify-center hover:bg-[#4C1D4F] hover:text-white transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold text-[#4C1D4F]">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                    aria-label="Increase quantity"
                    className="w-7 h-7 rounded-full bg-white text-[#4C1D4F] flex items-center justify-center hover:bg-[#4C1D4F] hover:text-white transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAdd}
              className="w-full py-3 px-5 rounded-full bg-[#4C1D4F] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#38133A] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              {outOfStock
                ? 'Out of Stock'
                : `Add to Cart · ${formatRs(product.price * qty)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductModal({ product, onClose }: ProductModalProps) {
  if (!product) return null;
  return (
    <ProductModalBody key={product.id} product={product} onClose={onClose} />
  );
}

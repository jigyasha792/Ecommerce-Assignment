'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCartStore } from '@/store/cart';
import { useIsClient } from '@/lib/use-is-client';
import { DELIVERY_FEE, formatRs } from '@/lib/types';
import { ProductImage } from './ProductImage';

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem } = useCartStore();
  const mounted = useIsClient();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, closeCart]);

  if (!mounted || !isOpen) return null;

  const subtotal = items.reduce(
    (sum, entry) => sum + entry.product.price * entry.quantity,
    0,
  );
  const total = subtotal > 0 ? subtotal + DELIVERY_FEE : 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close cart backdrop"
        onClick={closeCart}
        className="absolute inset-0 bg-[#4C1D4F]/35 backdrop-blur-[2px] cursor-pointer"
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="relative z-10 w-full max-w-md bg-[#FBF8F1] h-full shadow-2xl flex flex-col border-l border-[#4C1D4F]/10"
      >
        <div className="flex items-center justify-between px-6 py-5 bg-[#F1E9CC] border-b border-[#4C1D4F]/10">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#4C1D4F]" />
            <h2 className="text-lg font-bold text-[#4C1D4F]">Your Cart</h2>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white text-[#4C1D4F]">
              {items.reduce((sum, i) => sum + i.quantity, 0)}
            </span>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="w-9 h-9 rounded-full bg-white text-[#4C1D4F] flex items-center justify-center hover:bg-[#4C1D4F] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center text-3xl mb-4 shadow-sm">
                🛍️
              </div>
              <p className="font-semibold text-[#4C1D4F] text-base">
                Your cart is empty
              </p>
              <p className="text-sm text-[#4C1D4F]/70 mt-1 max-w-[240px]">
                Add cozy treats from the shop or accept a surprise package from the Mood Board.
              </p>
              <Link
                href="/shop"
                onClick={closeCart}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#4C1D4F] text-white text-sm font-semibold hover:bg-[#38133A] transition-colors"
              >
                Browse Shop
              </Link>
            </div>
          ) : (
            items.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="bg-white rounded-2xl p-3 flex gap-3 shadow-sm border border-[#4C1D4F]/10"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-[#FBF8F1]">
                  <ProductImage product={product} className="w-full h-full" />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#4C1D4F] truncate">
                        {product.name}
                      </p>
                      <p className="text-xs text-[#4C1D4F]/65">
                        {formatRs(product.price)} each
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(product.id)}
                      aria-label={`Remove ${product.name}`}
                      className="text-[#4C1D4F]/50 hover:text-rose-600 transition-colors p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="inline-flex items-center gap-1 rounded-full bg-[#F1E9CC]/60 px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        aria-label={`Decrease quantity of ${product.name}`}
                        className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-[#4C1D4F] hover:bg-[#4C1D4F] hover:text-white transition-colors cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold text-[#4C1D4F]">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                        aria-label={`Increase quantity of ${product.name}`}
                        disabled={quantity >= Math.min(10, product.stock)}
                        className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-[#4C1D4F] hover:bg-[#4C1D4F] hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="font-bold text-sm text-[#4C1D4F]">
                      {formatRs(product.price * quantity)}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 bg-white border-t border-[#4C1D4F]/10 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#4C1D4F]/75">
                <span>Items subtotal</span>
                <span className="font-medium text-[#4C1D4F]">{formatRs(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#4C1D4F]/75">
                <span>Delivery fee</span>
                <span className="font-medium text-[#4C1D4F]">{formatRs(DELIVERY_FEE)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#4C1D4F] pt-2 border-t border-[#4C1D4F]/10">
                <span>Total</span>
                <span>{formatRs(total)}</span>
              </div>
            </div>
            <Link
              href="/checkout"
              onClick={closeCart}
              className="w-full py-3.5 px-5 rounded-full bg-[#4C1D4F] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#38133A] transition-colors shadow-sm"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}

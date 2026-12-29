'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '@/lib/types';

export interface CartEntry {
  product: Product;
  quantity: number;
}

interface CartStore {
  items: CartEntry[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  itemCount: () => number;
  subtotal: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
      addItem: (product, quantity = 1) => {
        set((state) => {
          const existing = state.items.find((i) => i.product.id === product.id);
          if (existing) {
            const nextQty = Math.min(10, product.stock, existing.quantity + quantity);
            return {
              items: state.items.map((i) =>
                i.product.id === product.id ? { ...i, product, quantity: nextQty } : i,
              ),
            };
          }
          const initialQty = Math.min(10, product.stock, Math.max(1, quantity));
          if (initialQty <= 0) return state;
          return {
            items: [...state.items, { product, quantity: initialQty }],
          };
        });
      },
      removeItem: (productId) => {
        set((state) => ({
          items: state.items.filter((i) => i.product.id !== productId),
        }));
      },
      updateQuantity: (productId, quantity) => {
        set((state) => {
          if (quantity <= 0) {
            return {
              items: state.items.filter((i) => i.product.id !== productId),
            };
          }
          return {
            items: state.items.map((i) => {
              if (i.product.id !== productId) return i;
              const clamped = Math.min(10, i.product.stock, quantity);
              return { ...i, quantity: clamped };
            }),
          };
        });
      },
      clearCart: () => set({ items: [] }),
      itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: () =>
        get().items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
    }),
    {
      name: 'moodmart-cart',
      partialize: (state) => ({ items: state.items }),
    },
  ),
);

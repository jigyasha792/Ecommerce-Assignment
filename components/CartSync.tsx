'use client';

import { useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useCartStore, type CartEntry } from '@/store/cart';
import type { Product } from '@/lib/types';

/**
 * Syncs guest localStorage cart with Supabase `cart_items` on login
 * and keeps both updated while authenticated.
 */
export function CartSync() {
  const userIdRef = useRef<string | null>(null);
  const syncingRef = useRef(false);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) return;

    const supabase = createClient();

    async function mergeAndLoad(uid: string) {
      if (syncingRef.current) return;
      syncingRef.current = true;
      try {
        const localItems = useCartStore.getState().items;

        // Read existing DB cart
        const { data: dbRows } = await supabase
          .from('cart_items')
          .select(
            'product_id, quantity, product:products (id, slug, name, description, price, category, image_url, stock, is_active, created_at)',
          )
          .eq('user_id', uid);

        const mergedQty = new Map<string, number>();
        const productById = new Map<string, Product>();

        for (const row of dbRows ?? []) {
          const prod = Array.isArray(row.product) ? row.product[0] : row.product;
          if (!prod) continue;
          const p = prod as Product;
          productById.set(p.id, p);
          mergedQty.set(p.id, Number(row.quantity));
        }

        // Merge local guest items (take sum capped at 10 and stock)
        const upserts: Array<{
          user_id: string;
          product_id: string;
          quantity: number;
        }> = [];
        for (const entry of localItems) {
          productById.set(entry.product.id, entry.product);
          const existing = mergedQty.get(entry.product.id) ?? 0;
          const next = Math.min(
            10,
            Math.max(1, entry.product.stock),
            existing + entry.quantity,
          );
          if (existing !== next) {
            mergedQty.set(entry.product.id, next);
            upserts.push({
              user_id: uid,
              product_id: entry.product.id,
              quantity: next,
            });
          }
        }

        if (upserts.length > 0) {
          await supabase
            .from('cart_items')
            .upsert(upserts, { onConflict: 'user_id,product_id' });
        }

        const nextEntries: CartEntry[] = [];
        for (const [pid, qty] of mergedQty.entries()) {
          const prod = productById.get(pid);
          if (prod && prod.is_active && qty > 0) {
            nextEntries.push({ product: prod, quantity: qty });
          }
        }

        useCartStore.setState({ items: nextEntries });
      } finally {
        syncingRef.current = false;
      }
    }

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        userIdRef.current = user.id;
        void mergeAndLoad(user.id);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUid = session?.user?.id ?? null;
      if (event === 'SIGNED_IN' && nextUid && nextUid !== userIdRef.current) {
        userIdRef.current = nextUid;
        void mergeAndLoad(nextUid);
      } else if (event === 'SIGNED_OUT') {
        userIdRef.current = null;
      }
    });

    // Keep DB updated whenever cart items change while logged in
    let prevItems = useCartStore.getState().items;
    const unsubStore = useCartStore.subscribe((state) => {
      const uid = userIdRef.current;
      if (!uid || syncingRef.current) {
        prevItems = state.items;
        return;
      }
      if (state.items === prevItems) return;

      const nextMap = new Map(
        state.items.map((i) => [i.product.id, i.quantity]),
      );
      const prevMap = new Map(prevItems.map((i) => [i.product.id, i.quantity]));
      prevItems = state.items;

      const toUpsert: Array<{
        user_id: string;
        product_id: string;
        quantity: number;
      }> = [];
      for (const [pid, qty] of nextMap.entries()) {
        if (prevMap.get(pid) !== qty) {
          toUpsert.push({ user_id: uid, product_id: pid, quantity: qty });
        }
      }
      const toDelete: string[] = [];
      for (const pid of prevMap.keys()) {
        if (!nextMap.has(pid)) toDelete.push(pid);
      }

      if (toUpsert.length > 0) {
        void supabase
          .from('cart_items')
          .upsert(toUpsert, { onConflict: 'user_id,product_id' });
      }
      if (toDelete.length > 0) {
        void supabase
          .from('cart_items')
          .delete()
          .eq('user_id', uid)
          .in('product_id', toDelete);
      }
    });

    return () => {
      subscription.unsubscribe();
      unsubStore();
    };
  }, []);

  return null;
}

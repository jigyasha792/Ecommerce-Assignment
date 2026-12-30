import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { MOCK_ORDERS } from '@/data/mock';
import type { Order, Product } from '@/lib/types';

interface RawOrderItem {
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  product: Product | Product[] | null;
}

interface RawOrder {
  id: string;
  user_id: string;
  recommendation_id: string | null;
  total: number;
  delivery_fee: number;
  full_name: string;
  phone: string;
  address: string;
  payment_status: Order['payment_status'];
  order_status: Order['order_status'];
  transaction_uuid: string;
  payment_ref: string | null;
  created_at: string;
  order_items: RawOrderItem[] | null;
}

export interface OrdersQueryResult {
  orders: Order[];
  source: 'supabase' | 'mock';
  error: string | null;
}

export async function getMyOrders(
  userId: string | null,
): Promise<OrdersQueryResult> {
  if (!isSupabaseConfigured()) {
    return { orders: MOCK_ORDERS, source: 'mock', error: null };
  }

  if (!userId) {
    return { orders: [], source: 'supabase', error: null };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('orders')
      .select(
        `
        id,
        user_id,
        recommendation_id,
        total,
        delivery_fee,
        full_name,
        phone,
        address,
        payment_status,
        order_status,
        transaction_uuid,
        payment_ref,
        created_at,
        order_items (
          order_id,
          product_id,
          quantity,
          unit_price,
          product:products (
            id, slug, name, description, price, category, image_url, stock, is_active, created_at
          )
        )
      `,
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      return { orders: [], source: 'supabase', error: error.message };
    }

    const orders: Order[] = ((data ?? []) as unknown as RawOrder[]).map(
      (row) => ({
        id: row.id,
        user_id: row.user_id,
        recommendation_id: row.recommendation_id,
        total: row.total,
        delivery_fee: row.delivery_fee,
        full_name: row.full_name,
        phone: row.phone,
        address: row.address,
        payment_status: row.payment_status,
        order_status: row.order_status,
        transaction_uuid: row.transaction_uuid,
        payment_ref: row.payment_ref,
        created_at: row.created_at,
        items: (row.order_items ?? []).map((item) => {
          const prod = Array.isArray(item.product)
            ? item.product[0]
            : item.product;
          return {
            order_id: item.order_id,
            product_id: item.product_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
            product: prod ?? undefined,
          };
        }),
      }),
    );

    return { orders, source: 'supabase', error: null };
  } catch (err) {
    return {
      orders: [],
      source: 'supabase',
      error: err instanceof Error ? err.message : 'Failed to load orders.',
    };
  }
}

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  MOCK_MOOD_BOARD,
  MOCK_ORDERS,
  MOCK_PRODUCTS,
  MOCK_REPORTS,
} from '@/data/mock';
import type {
  MoodPostStatus,
  MoodType,
  Order,
  Product,
  RecommendationStatus,
} from '@/lib/types';

export interface AdminReport {
  id: string;
  reporter_id: string;
  mood_post_id: string | null;
  recommendation_id: string | null;
  reason: string;
  created_at: string;
  mood_post: {
    id: string;
    mood: MoodType;
    message: string;
    status: MoodPostStatus;
  } | null;
  recommendation: {
    id: string;
    note: string;
    status: RecommendationStatus;
  } | null;
}

export interface AdminDataResult {
  products: Product[];
  orders: Order[];
  reports: AdminReport[];
  error: string | null;
}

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

interface RawReport {
  id: string;
  reporter_id: string;
  mood_post_id: string | null;
  recommendation_id: string | null;
  reason: string;
  created_at: string;
  mood_post:
    | { id: string; mood: MoodType; message: string; status: MoodPostStatus }
    | Array<{
        id: string;
        mood: MoodType;
        message: string;
        status: MoodPostStatus;
      }>
    | null;
  recommendation:
    | { id: string; note: string; status: RecommendationStatus }
    | Array<{ id: string; note: string; status: RecommendationStatus }>
    | null;
}

export async function getAdminData(): Promise<AdminDataResult> {
  if (!isSupabaseConfigured()) {
    return {
      products: MOCK_PRODUCTS,
      orders: MOCK_ORDERS,
      reports: MOCK_REPORTS.map((r) => {
        const post = MOCK_MOOD_BOARD.find((p) => p.id === r.mood_post_id);
        return {
          ...r,
          mood_post: post
            ? {
                id: post.id,
                mood: post.mood,
                message: post.message,
                status: 'open',
              }
            : null,
          recommendation: null,
        };
      }),
      error: null,
    };
  }

  try {
    const supabase = await createClient();

    const [productsRes, ordersRes, reportsRes] = await Promise.all([
      supabase
        .from('products')
        .select(
          'id, slug, name, description, price, category, image_url, stock, is_active, created_at',
        )
        .order('created_at', { ascending: false }),
      supabase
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
        .order('created_at', { ascending: false }),
      supabase
        .from('reports')
        .select(
          `
          id,
          reporter_id,
          mood_post_id,
          recommendation_id,
          reason,
          created_at,
          mood_post:mood_posts ( id, mood, message, status ),
          recommendation:recommendations ( id, note, status )
        `,
        )
        .order('created_at', { ascending: false }),
    ]);

    const firstError =
      productsRes.error?.message ||
      ordersRes.error?.message ||
      reportsRes.error?.message ||
      null;

    if (firstError) {
      return { products: [], orders: [], reports: [], error: firstError };
    }

    const orders: Order[] = (
      (ordersRes.data ?? []) as unknown as RawOrder[]
    ).map((row) => ({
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
    }));

    const reports: AdminReport[] = (
      (reportsRes.data ?? []) as unknown as RawReport[]
    ).map((row) => ({
      id: row.id,
      reporter_id: row.reporter_id,
      mood_post_id: row.mood_post_id,
      recommendation_id: row.recommendation_id,
      reason: row.reason,
      created_at: row.created_at,
      mood_post: Array.isArray(row.mood_post)
        ? (row.mood_post[0] ?? null)
        : row.mood_post,
      recommendation: Array.isArray(row.recommendation)
        ? (row.recommendation[0] ?? null)
        : row.recommendation,
    }));

    return {
      products: (productsRes.data ?? []) as Product[],
      orders,
      reports,
      error: null,
    };
  } catch (err) {
    return {
      products: [],
      orders: [],
      reports: [],
      error: err instanceof Error ? err.message : 'Failed to load admin data.',
    };
  }
}

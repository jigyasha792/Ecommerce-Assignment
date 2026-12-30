import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import type { Product } from '@/lib/types';
import {
  getSupabasePublishableKey,
  getSupabaseUrl,
  isSupabaseConfigured,
} from '@/lib/supabase/config';
import productsJson from '@/data/products.json';

export interface ProductQueryResult {
  products: Product[];
  source: 'supabase' | 'mock';
  error: string | null;
}

export async function getActiveProducts(): Promise<ProductQueryResult> {
  if (!isSupabaseConfigured()) {
    return {
      products: productsJson as Product[],
      source: 'mock',
      error: null,
    };
  }

  try {
    const supabase = createSupabaseClient(
      getSupabaseUrl()!,
      getSupabasePublishableKey()!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    const { data, error } = await supabase
      .from('products')
      .select(
        'id, slug, name, description, price, category, image_url, stock, is_active, created_at',
      )
      .eq('is_active', true)
      .order('created_at', { ascending: true });

    if (error) {
      return {
        products: [],
        source: 'supabase',
        error: error.message,
      };
    }

    return {
      products: (data ?? []) as Product[],
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    return {
      products: [],
      source: 'supabase',
      error: err instanceof Error ? err.message : 'Failed to load products.',
    };
  }
}

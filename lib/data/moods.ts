import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  MOCK_MOOD_BOARD,
  MOCK_MY_POSTS,
  MOCK_RECEIVED_RECOMMENDATIONS,
  MOCK_SENT_RECOMMENDATIONS,
} from '@/data/mock';
import type {
  MoodBoardItem,
  MoodPost,
  Product,
  Recommendation,
} from '@/lib/types';

export interface MoodBoardQueryResult {
  posts: MoodBoardItem[];
  source: 'supabase' | 'mock';
  error: string | null;
}

/**
 * Always reads from the anonymous `mood_board` view — never from `mood_posts`.
 */
export async function getMoodBoard(): Promise<MoodBoardQueryResult> {
  if (!isSupabaseConfigured()) {
    return {
      posts: MOCK_MOOD_BOARD,
      source: 'mock',
      error: null,
    };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('mood_board')
      .select('id, mood, message, budget, preferences, created_at, is_mine')
      .order('created_at', { ascending: false });

    if (error) {
      return { posts: [], source: 'supabase', error: error.message };
    }

    return {
      posts: (data ?? []) as MoodBoardItem[],
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    return {
      posts: [],
      source: 'supabase',
      error: err instanceof Error ? err.message : 'Failed to load mood board.',
    };
  }
}

interface RawRecommendationItem {
  recommendation_id: string;
  product_id: string;
  quantity: number;
  product: Product | Product[] | null;
}

interface RawRecommendation {
  id: string;
  mood_post_id: string;
  recommender_id: string;
  note: string;
  status: Recommendation['status'];
  created_at: string;
  recommendation_items: RawRecommendationItem[] | null;
}

function normalizeRecommendations(
  rows: RawRecommendation[] | null | undefined,
): Recommendation[] {
  if (!rows) return [];
  return rows.map((row) => ({
    id: row.id,
    mood_post_id: row.mood_post_id,
    recommender_id: row.recommender_id,
    note: row.note,
    status: row.status,
    created_at: row.created_at,
    items: (row.recommendation_items ?? []).map((item) => {
      const prod = Array.isArray(item.product) ? item.product[0] : item.product;
      return {
        recommendation_id: item.recommendation_id,
        product_id: item.product_id,
        quantity: item.quantity,
        product: prod ?? undefined,
      };
    }),
  }));
}

export interface AccountMoodData {
  myPosts: MoodPost[];
  receivedRecs: Recommendation[];
  sentRecs: Recommendation[];
  source: 'supabase' | 'mock';
  error: string | null;
}

export async function getAccountMoodData(
  userId: string | null,
): Promise<AccountMoodData> {
  if (!isSupabaseConfigured()) {
    return {
      myPosts: MOCK_MY_POSTS,
      receivedRecs: MOCK_RECEIVED_RECOMMENDATIONS,
      sentRecs: MOCK_SENT_RECOMMENDATIONS,
      source: 'mock',
      error: null,
    };
  }

  if (!userId) {
    return {
      myPosts: [],
      receivedRecs: [],
      sentRecs: [],
      source: 'supabase',
      error: null,
    };
  }

  try {
    const supabase = await createClient();

    const { data: postsData, error: postsErr } = await supabase
      .from('mood_posts')
      .select(
        'id, user_id, mood, message, budget, preferences, status, created_at',
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (postsErr) {
      return {
        myPosts: [],
        receivedRecs: [],
        sentRecs: [],
        source: 'supabase',
        error: postsErr.message,
      };
    }

    const myPosts = (postsData ?? []) as MoodPost[];
    const postIds = myPosts.map((p) => p.id);

    const recSelect = `
      id,
      mood_post_id,
      recommender_id,
      note,
      status,
      created_at,
      recommendation_items (
        recommendation_id,
        product_id,
        quantity,
        product:products (
          id, slug, name, description, price, category, image_url, stock, is_active, created_at
        )
      )
    `;

    let receivedRecs: Recommendation[] = [];
    if (postIds.length > 0) {
      const { data: recData, error: recErr } = await supabase
        .from('recommendations')
        .select(recSelect)
        .in('mood_post_id', postIds)
        .neq('status', 'hidden')
        .order('created_at', { ascending: false });

      if (recErr) {
        return {
          myPosts,
          receivedRecs: [],
          sentRecs: [],
          source: 'supabase',
          error: recErr.message,
        };
      }
      receivedRecs = normalizeRecommendations(
        recData as unknown as RawRecommendation[],
      );
    }

    const { data: sentData, error: sentErr } = await supabase
      .from('recommendations')
      .select(recSelect)
      .eq('recommender_id', userId)
      .order('created_at', { ascending: false });

    if (sentErr) {
      return {
        myPosts,
        receivedRecs,
        sentRecs: [],
        source: 'supabase',
        error: sentErr.message,
      };
    }

    return {
      myPosts,
      receivedRecs,
      sentRecs: normalizeRecommendations(
        sentData as unknown as RawRecommendation[],
      ),
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    return {
      myPosts: [],
      receivedRecs: [],
      sentRecs: [],
      source: 'supabase',
      error: err instanceof Error ? err.message : 'Failed to load moods.',
    };
  }
}

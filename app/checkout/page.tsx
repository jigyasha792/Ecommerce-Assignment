import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { getCurrentAuth } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getRecommendationById } from '@/data/mock';
import { CheckoutClient } from '@/components/CheckoutClient';
import type { Product, Recommendation } from '@/lib/types';

interface CheckoutPageProps {
  searchParams: Promise<{ rec?: string; status?: string; mode?: string }>;
}

async function CheckoutContent({ searchParams }: CheckoutPageProps) {
  const params = await searchParams;
  const recId = params.rec ?? null;
  const statusParam = params.status ?? null;
  const modeParam = params.mode ?? null;

  const { configured, user } = await getCurrentAuth();

  if (!configured) {
    const mockRec = recId ? (getRecommendationById(recId) ?? null) : null;
    return (
      <CheckoutClient
        configured={false}
        recId={recId}
        statusParam={statusParam}
        modeParam={modeParam}
        recommendation={mockRec}
        recommendationError={
          recId && !mockRec ? 'This sample package was not found.' : null
        }
      />
    );
  }

  // Allow viewing payment result banner even if redirect loses focus, otherwise require login
  if (!user && !statusParam) {
    const nextUrl = recId
      ? `/checkout?rec=${encodeURIComponent(recId)}`
      : '/checkout';
    redirect(`/account?next=${encodeURIComponent(nextUrl)}`);
  }

  let recommendation: Recommendation | null = null;
  let recommendationError: string | null = null;

  if (recId && user && !statusParam) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('recommendations')
      .select(
        `
        id,
        mood_post_id,
        recommender_id,
        note,
        status,
        created_at,
        mood_post:mood_posts ( user_id, status ),
        recommendation_items (
          recommendation_id,
          product_id,
          quantity,
          product:products (
            id, slug, name, description, price, category, image_url, stock, is_active, created_at
          )
        )
      `,
      )
      .eq('id', recId)
      .maybeSingle();

    if (error || !data) {
      recommendationError = 'This surprise package could not be found.';
    } else {
      const moodPost = Array.isArray(data.mood_post)
        ? data.mood_post[0]
        : data.mood_post;
      if (!moodPost || moodPost.user_id !== user.id) {
        recommendationError =
          'You do not have permission to buy this package.';
      } else if (moodPost.status !== 'open' || data.status !== 'pending') {
        recommendationError =
          'This surprise package is no longer open for purchase.';
      } else {
        recommendation = {
          id: data.id as string,
          mood_post_id: data.mood_post_id as string,
          recommender_id: data.recommender_id as string,
          note: data.note as string,
          status: data.status as Recommendation['status'],
          created_at: data.created_at as string,
          items: (data.recommendation_items ?? []).map((item) => {
            const prod = Array.isArray(item.product)
              ? item.product[0]
              : item.product;
            return {
              recommendation_id: item.recommendation_id as string,
              product_id: item.product_id as string,
              quantity: Number(item.quantity),
              product: (prod as Product) ?? undefined,
            };
          }),
        };
      }
    }
  }

  return (
    <CheckoutClient
      configured={true}
      recId={recId}
      statusParam={statusParam}
      modeParam={modeParam}
      recommendation={recommendation}
      recommendationError={recommendationError}
    />
  );
}

export default function CheckoutPage(props: CheckoutPageProps) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm font-medium text-[#4C1D4F]/70">
          Loading checkout...
        </div>
      }
    >
      <CheckoutContent searchParams={props.searchParams} />
    </Suspense>
  );
}

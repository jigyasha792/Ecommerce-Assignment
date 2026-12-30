import { Suspense } from 'react';
import { getCurrentAuth } from '@/lib/auth';
import { getActiveProducts } from '@/lib/data/products';
import { getMoodBoard } from '@/lib/data/moods';
import { MoodsClient } from '@/components/MoodsClient';
import { EmptyState } from '@/components/EmptyState';

async function MoodsContent() {
  const [{ configured, user }, boardResult, productsResult] = await Promise.all(
    [getCurrentAuth(), getMoodBoard(), getActiveProducts()],
  );

  if (boardResult.error) {
    return (
      <EmptyState
        emoji="⚠️"
        title="Could not load Mood Board"
        description={boardResult.error}
      />
    );
  }

  return (
    <MoodsClient
      configured={configured}
      userId={user?.id ?? null}
      initialPosts={boardResult.posts}
      products={productsResult.products}
    />
  );
}

export default function MoodsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm font-medium text-[#4C1D4F]/70">
          Loading mood board...
        </div>
      }
    >
      <MoodsContent />
    </Suspense>
  );
}

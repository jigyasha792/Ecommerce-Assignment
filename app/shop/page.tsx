import { getActiveProducts } from '@/lib/data/products';
import { ShopClient } from '@/components/ShopClient';
import { SupabaseBanner } from '@/components/SupabaseBanner';
import { EmptyState } from '@/components/EmptyState';

export default async function ShopPage() {
  const { products, source, error } = await getActiveProducts();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4C1D4F]">
          Shop
        </h1>
        <p className="text-sm sm:text-base text-[#4C1D4F]/75 mt-1">
          Cozy chocolates, candles, stationery, and cute accessories — no mood
          post required.
        </p>
      </div>

      {source === 'mock' && (
        <SupabaseBanner context="showing sample catalog from data/products.json" />
      )}

      {error ? (
        <EmptyState
          emoji="⚠️"
          title="Could not load products"
          description={error}
        />
      ) : (
        <ShopClient initialProducts={products} />
      )}
    </div>
  );
}

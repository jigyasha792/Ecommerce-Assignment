'use client';

import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { MOCK_PRODUCTS } from '@/data/mock';
import { CATEGORY_META, formatRs, type Category, type Product } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';
import { ProductModal } from '@/components/ProductModal';
import { EmptyState } from '@/components/EmptyState';

const CATEGORIES: Array<'all' | Category> = [
  'all',
  'chocolates',
  'candles',
  'stationery',
  'accessories',
];

export default function ShopPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | Category>('all');
  const [maxPrice, setMaxPrice] = useState<number>(500);
  const [sort, setSort] = useState<'featured' | 'price-asc' | 'price-desc'>(
    'featured',
  );
  const [selected, setSelected] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = MOCK_PRODUCTS.filter((p) => {
      if (!p.is_active) return false;
      if (category !== 'all' && p.category !== category) return false;
      if (p.price > maxPrice) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sort === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [search, category, maxPrice, sort]);

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setMaxPrice(500);
    setSort('featured');
  };

  const hasFilters =
    search !== '' || category !== 'all' || maxPrice < 500 || sort !== 'featured';

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4C1D4F]">
            Shop
          </h1>
          <p className="text-sm sm:text-base text-[#4C1D4F]/75 mt-1">
            Cozy chocolates, candles, stationery, and cute accessories — no mood
            post required.
          </p>
        </div>
        <span className="self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-white text-xs font-semibold text-[#4C1D4F] shadow-sm border border-[#4C1D4F]/10">
          {filteredProducts.length}{' '}
          {filteredProducts.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {/* Filters Panel */}
      <div className="bg-white rounded-[28px] p-4 sm:p-6 shadow-sm border border-[#4C1D4F]/10 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-center">
          {/* Search */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#4C1D4F]/50 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chocolates, candles, pens..."
              aria-label="Search products"
              className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#FBF8F1] border border-[#4C1D4F]/15 text-sm text-[#4C1D4F] placeholder:text-[#4C1D4F]/45 focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30"
            />
          </div>

          {/* Max Price Slider */}
          <div className="md:col-span-4 flex items-center gap-3 px-4 py-2 rounded-full bg-[#FBF8F1] border border-[#4C1D4F]/15">
            <SlidersHorizontal className="w-4 h-4 text-[#4C1D4F]/60 shrink-0" />
            <label
              htmlFor="max-price"
              className="text-xs font-semibold text-[#4C1D4F] whitespace-nowrap"
            >
              Max: {formatRs(maxPrice)}
            </label>
            <input
              id="max-price"
              type="range"
              min={80}
              max={500}
              step={10}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#4C1D4F] cursor-pointer"
            />
          </div>

          {/* Sort */}
          <div className="md:col-span-3">
            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as 'featured' | 'price-asc' | 'price-desc')
              }
              aria-label="Sort products"
              className="w-full px-4 py-2.5 rounded-full bg-[#FBF8F1] border border-[#4C1D4F]/15 text-sm font-medium text-[#4C1D4F] focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30 cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category pills */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#4C1D4F] text-white shadow-sm'
                    : 'bg-[#F1E9CC]/60 text-[#4C1D4F] hover:bg-[#F1E9CC]'
                }`}
              >
                {cat === 'all'
                  ? 'All items'
                  : `${CATEGORY_META[cat].emoji} ${CATEGORY_META[cat].label}`}
              </button>
            );
          })}
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-[#4C1D4F]/75 hover:text-[#4C1D4F] hover:bg-[#FBF8F1] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <EmptyState
          emoji="🔍"
          title="No products match your filters"
          description="Try raising the price slider, switching categories, or clearing your search."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-full bg-[#4C1D4F] text-white text-sm font-semibold hover:bg-[#38133A] cursor-pointer"
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onView={setSelected}
            />
          ))}
        </div>
      )}

      <ProductModal product={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

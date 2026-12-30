import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowRight, Sparkles, Gift, Heart, ShoppingBag } from 'lucide-react';
import { getActiveProducts } from '@/lib/data/products';
import { getMoodBoard } from '@/lib/data/moods';
import { MOOD_META, formatRs } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';
import { MoodBadge } from '@/components/MoodBadge';

const STEPS = [
  {
    number: '01',
    icon: Sparkles,
    emoji: '💭',
    title: 'Post your mood anonymously',
    text: 'Share how your day feels, a short note, your budget, and a few preferences — never your name or contact info.',
  },
  {
    number: '02',
    icon: Gift,
    emoji: '🎁',
    title: 'A stranger builds a package',
    text: 'Someone kind picks cozy items from the MoodMart catalog within your budget and tucks in a thoughtful note.',
  },
  {
    number: '03',
    icon: Heart,
    emoji: '💜',
    title: 'Decide & pay with eSewa',
    text: 'Peek at the surprise package inside your account. Love it? Check out safely through the eSewa sandbox.',
  },
];

async function LatestMoodsList() {
  const { posts } = await getMoodBoard();
  const latestMoods = posts.slice(0, 3);

  if (latestMoods.length === 0) {
    return (
      <div className="bg-white rounded-[28px] p-8 text-center text-sm text-[#4C1D4F]/70 border border-[#4C1D4F]/10">
        No open mood posts yet. Be the first to share on the Mood Board!
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
      {latestMoods.map((post) => (
        <article
          key={post.id}
          className="bg-white rounded-[28px] p-5 shadow-sm border border-[#4C1D4F]/10 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <MoodBadge mood={post.mood} />
            <span className="text-xs font-bold text-[#4C1D4F] bg-[#F1E9CC]/80 px-2.5 py-1 rounded-full">
              Up to {formatRs(post.budget)}
            </span>
          </div>
          <p className="text-sm text-[#4C1D4F]/85 leading-relaxed flex-1">
            &ldquo;{post.message}&rdquo;
          </p>
          {post.preferences.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {post.preferences.map((pref) => (
                <span
                  key={pref}
                  className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#FBF8F1] text-[#4C1D4F]/75 border border-[#4C1D4F]/10"
                >
                  #{pref}
                </span>
              ))}
            </div>
          )}
          <Link
            href="/moods"
            className="mt-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-[#4C1D4F] text-white text-xs font-semibold hover:bg-[#38133A] transition-colors"
          >
            Cheer them up 🎁
          </Link>
        </article>
      ))}
    </div>
  );
}

export default async function HomePage() {
  const { products } = await getActiveProducts();
  const featuredProducts = products.slice(0, 4);

  return (
    <div className="space-y-12 md:space-y-16">
      {/* Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white text-[#4C1D4F] text-xs sm:text-sm font-semibold shadow-sm border border-[#4C1D4F]/10">
            <span aria-hidden="true">✨</span> Anonymous mood-based gifting
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#4C1D4F] leading-[1.15] tracking-tight">
            Sometimes, a stranger knows just what you need.
          </h1>
          <p className="text-sm sm:text-base lg:text-lg text-[#4C1D4F]/80 max-w-xl leading-relaxed">
            Post your mood without revealing who you are, and let a kind stranger
            curate a tiny comfort box from our shop within your budget — or just
            browse our cozy treats anytime.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/moods"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#4C1D4F] text-white font-semibold text-sm sm:text-base shadow-md hover:bg-[#38133A] transition-colors"
            >
              Visit Mood Board
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-[#4C1D4F] font-semibold text-sm sm:text-base shadow-sm border border-[#4C1D4F]/15 hover:bg-[#F1E9CC] transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              Browse Shop
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white rounded-[36px] p-6 sm:p-7 shadow-md border border-[#4C1D4F]/10 space-y-4">
            <div className="flex items-center justify-between">
              <MoodBadge mood="stressed" />
              <span className="text-xs font-bold text-[#4C1D4F]/60">
                Budget: Rs. 500
              </span>
            </div>
            <p className="text-sm sm:text-base text-[#4C1D4F] font-medium leading-relaxed">
              &ldquo;Finals week is hitting hard. Something tiny, cozy, and sweet
              would help me breathe tonight.&rdquo;
            </p>
            <div className="rounded-2xl bg-[#FBF8F1] p-4 border border-[#4C1D4F]/10 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/60">
                🎁 Surprise package from a stranger
              </p>
              <div className="flex items-center justify-between text-sm font-semibold text-[#4C1D4F]">
                <span>🍫 Dark Chocolate Bar</span>
                <span>{formatRs(150)}</span>
              </div>
              <div className="flex items-center justify-between text-sm font-semibold text-[#4C1D4F]">
                <span>🕯️ Mini Scented Candle</span>
                <span>{formatRs(200)}</span>
              </div>
              <div className="pt-2 border-t border-[#4C1D4F]/10 flex items-center justify-between text-xs text-[#4C1D4F]/75">
                <span>&ldquo;You&apos;ve got this! Take a tiny break.&rdquo;</span>
                <span className="font-extrabold text-[#4C1D4F] text-sm">
                  {formatRs(350)}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(MOOD_META).map((m) => (
                <span
                  key={m.label}
                  className="text-xs px-2.5 py-1 rounded-full bg-[#F1E9CC]/60 text-[#4C1D4F] font-medium"
                >
                  {m.emoji} {m.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works (3 steps) */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#4C1D4F]">
              How it works
            </h2>
            <p className="text-sm text-[#4C1D4F]/70 mt-1">
              Three gentle steps from a feeling to a surprise at your door.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="bg-white rounded-[30px] p-6 shadow-sm border border-[#4C1D4F]/10 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#F1E9CC] flex items-center justify-center text-2xl">
                  {step.emoji}
                </div>
                <span className="text-2xl font-extrabold text-[#4C1D4F]/20">
                  {step.number}
                </span>
              </div>
              <h3 className="text-lg font-bold text-[#4C1D4F]">{step.title}</h3>
              <p className="text-sm text-[#4C1D4F]/75 leading-relaxed">
                {step.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#4C1D4F]">
              Featured Treats
            </h2>
            <p className="text-sm text-[#4C1D4F]/70 mt-1">
              Little comforts ready to gift or keep for yourself.
            </p>
          </div>
          <Link
            href="/shop"
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#4C1D4F] font-semibold text-sm shadow-sm hover:bg-[#4C1D4F] hover:text-white transition-colors"
          >
            View all
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Latest moods */}
      <section className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#4C1D4F]">
              Latest Moods
            </h2>
            <p className="text-sm text-[#4C1D4F]/70 mt-1">
              Anonymous posts waiting for a thoughtful surprise package.
            </p>
          </div>
          <Link
            href="/moods"
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#4C1D4F] font-semibold text-sm shadow-sm hover:bg-[#4C1D4F] hover:text-white transition-colors"
          >
            Open Board
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="bg-white rounded-[28px] p-8 text-center text-sm text-[#4C1D4F]/60">
              Loading latest moods...
            </div>
          }
        >
          <LatestMoodsList />
        </Suspense>
      </section>
    </div>
  );
}

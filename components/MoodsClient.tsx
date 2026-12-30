'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  Flag,
  Gift,
  Plus,
  Minus,
  Send,
  ShieldAlert,
  X,
  Check,
  Loader2,
  LogIn,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  checkContentSafety,
  isCrisisError,
  moodPostSchema,
  recommendationSchema,
  reportSchema,
} from '@/lib/validation';
import {
  MOOD_META,
  formatRs,
  type MoodBoardItem,
  type MoodType,
  type Product,
} from '@/lib/types';
import { MoodBadge } from '@/components/MoodBadge';
import { ProductImage } from '@/components/ProductImage';
import { EmptyState } from '@/components/EmptyState';
import { CrisisSupportCard } from '@/components/CrisisSupportCard';
import { SupabaseBanner } from '@/components/SupabaseBanner';
import { useToastStore } from '@/store/toast';

const MOOD_LIST = Object.keys(MOOD_META) as MoodType[];

interface MoodsClientProps {
  configured: boolean;
  userId: string | null;
  initialPosts: MoodBoardItem[];
  products: Product[];
}

export function MoodsClient({
  configured,
  userId,
  initialPosts,
  products,
}: MoodsClientProps) {
  const router = useRouter();
  const showToast = useToastStore((s) => s.showToast);

  const [posts, setPosts] = useState<MoodBoardItem[]>(initialPosts);
  const [filterMood, setFilterMood] = useState<'all' | MoodType>('all');

  // Post a mood form state
  const [mood, setMood] = useState<MoodType>('stressed');
  const [message, setMessage] = useState('');
  const [budget, setBudget] = useState(500);
  const [prefsInput, setPrefsInput] = useState('');
  const [formError, setFormError] = useState('');
  const [showPostCrisis, setShowPostCrisis] = useState(false);
  const [posting, setPosting] = useState(false);

  // "Cheer them up" package builder panel
  const [activePost, setActivePost] = useState<MoodBoardItem | null>(null);
  const [bundleQty, setBundleQty] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');
  const [bundleError, setBundleError] = useState('');
  const [showBundleCrisis, setShowBundleCrisis] = useState(false);
  const [sendingBundle, setSendingBundle] = useState(false);

  // Report modal state
  const [reportTarget, setReportTarget] = useState<MoodBoardItem | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportError, setReportError] = useState('');
  const [reporting, setReporting] = useState(false);

  const visiblePosts = useMemo(() => {
    if (filterMood === 'all') return posts;
    return posts.filter((p) => p.mood === filterMood);
  }, [posts, filterMood]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setShowPostCrisis(false);

    if (configured && !userId) {
      setFormError('Please log in first to post a mood.');
      return;
    }

    const prefs = prefsInput
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 5);

    const parsed = moodPostSchema.safeParse({
      mood,
      message,
      budget: Number(budget),
      preferences: prefs,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid mood post.');
      return;
    }

    const safety = checkContentSafety(parsed.data.message);
    if (!safety.ok) {
      if (safety.issue === 'crisis') {
        setShowPostCrisis(true);
      } else {
        setFormError(safety.message ?? 'Message blocked by safety filter.');
      }
      return;
    }

    if (!configured) {
      const localPost: MoodBoardItem = {
        id: `local-${Date.now()}`,
        mood: parsed.data.mood,
        message: parsed.data.message,
        budget: parsed.data.budget,
        preferences: parsed.data.preferences,
        created_at: new Date().toISOString(),
        is_mine: true,
      };
      setPosts((prev) => [localPost, ...prev]);
      setMessage('');
      setPrefsInput('');
      setBudget(500);
      showToast('Posted anonymously (preview — connect Supabase for live board).');
      return;
    }

    setPosting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('mood_posts')
        .insert({
          user_id: userId!,
          mood: parsed.data.mood,
          message: parsed.data.message,
          budget: parsed.data.budget,
          preferences: parsed.data.preferences,
        })
        .select('id, mood, message, budget, preferences, created_at')
        .single();

      if (error) {
        if (isCrisisError(error.message)) {
          setShowPostCrisis(true);
        } else {
          setFormError(error.message);
        }
        return;
      }

      const created: MoodBoardItem = {
        id: data.id,
        mood: data.mood as MoodType,
        message: data.message,
        budget: data.budget,
        preferences: data.preferences ?? [],
        created_at: data.created_at,
        is_mine: true,
      };

      setPosts((prev) => [created, ...prev]);
      setMessage('');
      setPrefsInput('');
      setBudget(500);
      showToast('Your anonymous mood is now live on the board!');
      router.refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not publish post.');
    } finally {
      setPosting(false);
    }
  };

  const openCheerPanel = (post: MoodBoardItem) => {
    setActivePost(post);
    setBundleQty({});
    setNote('');
    setBundleError('');
    setShowBundleCrisis(false);
  };

  const selectedEntries = useMemo(() => {
    return Object.entries(bundleQty)
      .filter(([, q]) => q > 0)
      .map(([id, quantity]) => ({
        product: products.find((p) => p.id === id)!,
        quantity,
      }))
      .filter((e) => e.product);
  }, [bundleQty, products]);

  const totalSelectedCount = selectedEntries.reduce(
    (sum, e) => sum + e.quantity,
    0,
  );
  const bundleTotal = selectedEntries.reduce(
    (sum, e) => sum + e.product.price * e.quantity,
    0,
  );
  const overBudget = activePost ? bundleTotal > activePost.budget : false;

  const adjustBundleItem = (productId: string, delta: number) => {
    setBundleError('');
    setBundleQty((prev) => {
      const current = prev[productId] ?? 0;
      const product = products.find((p) => p.id === productId);
      const maxForProduct = Math.min(5, product?.stock ?? 0);
      const next = Math.max(0, Math.min(maxForProduct, current + delta));
      const newTotalCount =
        Object.values(prev).reduce((s, v) => s + v, 0) - current + next;
      if (newTotalCount > 5) {
        setBundleError('You can pick up to 5 items total in a package.');
        return prev;
      }
      return { ...prev, [productId]: next };
    });
  };

  const handleSendPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePost) return;
    setBundleError('');
    setShowBundleCrisis(false);

    if (configured && !userId) {
      setBundleError('Please log in first to send a surprise package.');
      return;
    }

    const itemsPayload = selectedEntries.map((entry) => ({
      product_id: entry.product.id,
      quantity: entry.quantity,
    }));

    const parsed = recommendationSchema.safeParse({
      mood_post_id: activePost.id,
      note,
      items: itemsPayload,
    });

    if (!parsed.success) {
      setBundleError(
        parsed.error.issues[0]?.message ?? 'Please review your package.',
      );
      return;
    }

    if (bundleTotal > activePost.budget) {
      setBundleError(
        `This package is over budget (${formatRs(activePost.budget)}). Remove an item to continue.`,
      );
      return;
    }

    const safety = checkContentSafety(parsed.data.note);
    if (!safety.ok) {
      if (safety.issue === 'crisis') {
        setShowBundleCrisis(true);
      } else {
        setBundleError(safety.message ?? 'Note blocked by safety filter.');
      }
      return;
    }

    if (!configured) {
      showToast('Surprise package sent! (preview — connect Supabase for live RPC)');
      setActivePost(null);
      return;
    }

    setSendingBundle(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc('submit_recommendation', {
        p_post: parsed.data.mood_post_id,
        p_note: parsed.data.note,
        p_items: parsed.data.items,
      });

      if (error) {
        if (isCrisisError(error.message)) {
          setShowBundleCrisis(true);
        } else if (error.message.includes('duplicate key')) {
          setBundleError(
            'You have already sent a surprise package for this mood post.',
          );
        } else {
          setBundleError(error.message);
        }
        return;
      }

      showToast('Surprise package sent! The poster will see it in their account.');
      setActivePost(null);
      router.refresh();
    } catch (err) {
      setBundleError(
        err instanceof Error ? err.message : 'Could not send package.',
      );
    } finally {
      setSendingBundle(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    setReportError('');

    if (configured && !userId) {
      setReportError('Please log in to submit a report.');
      return;
    }

    const parsed = reportSchema.safeParse({ reason: reportReason });
    if (!parsed.success) {
      setReportError(parsed.error.issues[0]?.message ?? 'Invalid reason.');
      return;
    }

    if (!configured) {
      showToast('Report submitted (preview — connect Supabase for live reports).', 'info');
      setReportTarget(null);
      setReportReason('');
      return;
    }

    setReporting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('reports').insert({
        reporter_id: userId!,
        mood_post_id: reportTarget.id,
        reason: parsed.data.reason,
      });

      if (error) {
        setReportError(error.message);
        return;
      }

      showToast('Report submitted for admin review.', 'info');
      setReportTarget(null);
      setReportReason('');
    } catch (err) {
      setReportError(
        err instanceof Error ? err.message : 'Could not submit report.',
      );
    } finally {
      setReporting(false);
    }
  };

  const availableProducts = products.filter((p) => p.is_active && p.stock > 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4C1D4F]">
          Mood Board
        </h1>
        <p className="text-sm sm:text-base text-[#4C1D4F]/75 mt-1">
          Every post is completely anonymous. Share how you feel, or build a
          surprise package to brighten someone&apos;s day.
        </p>
      </div>

      {!configured && (
        <SupabaseBanner context="showing sample mood board — run supabase/schema.sql and phase3_safety_triggers.sql" />
      )}

      {/* Post-a-mood form */}
      <section className="bg-white rounded-[32px] p-5 sm:p-7 shadow-sm border border-[#4C1D4F]/10 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-[#4C1D4F]">
            Post a mood anonymously
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4C1D4F]/70 bg-[#F1E9CC]/70 px-3 py-1 rounded-full self-start">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            Don&apos;t share your name, phone number or address.
          </span>
        </div>

        {configured && !userId && (
          <div className="bg-[#FBF8F1] rounded-2xl p-4 border border-[#4C1D4F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#4C1D4F]/80">
              Log in to post a mood or send surprise packages. Your identity is
              never shown on the board.
            </p>
            <Link
              href="/account?next=/moods"
              className="shrink-0 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#4C1D4F] text-white text-xs sm:text-sm font-semibold hover:bg-[#38133A]"
            >
              <LogIn className="w-4 h-4" />
              Log in / Sign up
            </Link>
          </div>
        )}

        <form onSubmit={handleCreatePost} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65">
              How are you feeling?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {MOOD_LIST.map((m) => {
                const meta = MOOD_META[m];
                const active = mood === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl text-sm font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#4C1D4F] text-white border-[#4C1D4F] shadow-sm'
                        : 'bg-[#FBF8F1] text-[#4C1D4F] border-[#4C1D4F]/15 hover:bg-[#F1E9CC]/60'
                    }`}
                  >
                    <span aria-hidden="true">{meta.emoji}</span>
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-7 space-y-1.5">
              <label
                htmlFor="mood-message"
                className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65"
              >
                Short message (10–300 chars)
              </label>
              <textarea
                id="mood-message"
                rows={3}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (showPostCrisis) setShowPostCrisis(false);
                }}
                maxLength={300}
                placeholder="Tell strangers a little about your day and what might make you smile..."
                className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-3 text-sm text-[#4C1D4F] placeholder:text-[#4C1D4F]/45 focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30 resize-none"
              />
              <p className="text-[11px] text-[#4C1D4F]/55 text-right">
                {message.length}/300
              </p>
            </div>

            <div className="md:col-span-5 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="mood-budget"
                  className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65"
                >
                  Budget for items (Rs. 100 – Rs. 5000)
                </label>
                <input
                  id="mood-budget"
                  type="number"
                  min={100}
                  max={5000}
                  step={50}
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value))}
                  className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm font-semibold text-[#4C1D4F] focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30"
                />
                <p className="text-[11px] text-[#4C1D4F]/60">
                  Delivery fee ({formatRs(100)}) is added only if you choose to
                  buy.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="mood-prefs"
                  className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65"
                >
                  Preferences (comma-separated)
                </label>
                <input
                  id="mood-prefs"
                  type="text"
                  value={prefsInput}
                  onChange={(e) => setPrefsInput(e.target.value)}
                  placeholder="e.g. chocolate, pastel, cozy"
                  className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm text-[#4C1D4F] placeholder:text-[#4C1D4F]/45 focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30"
                />
              </div>
            </div>
          </div>

          {showPostCrisis && (
            <CrisisSupportCard onDismiss={() => setShowPostCrisis(false)} />
          )}

          {formError && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 px-4 py-2.5 rounded-xl border border-rose-200">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#4C1D4F]/60">
              Phone numbers, emails, and links are automatically blocked for
              privacy.
            </p>
            <button
              type="submit"
              disabled={posting || (configured && !userId)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#4C1D4F] text-white font-semibold text-sm hover:bg-[#38133A] disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
            >
              {posting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Post Anonymously
            </button>
          </div>
        </form>
      </section>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterMood('all')}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            filterMood === 'all'
              ? 'bg-[#4C1D4F] text-white shadow-sm'
              : 'bg-white text-[#4C1D4F] hover:bg-[#F1E9CC]'
          }`}
        >
          All moods ({posts.length})
        </button>
        {MOOD_LIST.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setFilterMood(m)}
            className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              filterMood === m
                ? 'bg-[#4C1D4F] text-white shadow-sm'
                : 'bg-white text-[#4C1D4F] hover:bg-[#F1E9CC]'
            }`}
          >
            {MOOD_META[m].emoji} {MOOD_META[m].label}
          </button>
        ))}
      </div>

      {/* Anonymous board */}
      {visiblePosts.length === 0 ? (
        <EmptyState
          emoji="💭"
          title="No moods here yet"
          description="Be the first to share this mood anonymously above!"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {visiblePosts.map((post) => (
            <article
              key={post.id}
              className="bg-white rounded-[28px] p-5 shadow-sm border border-[#4C1D4F]/10 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <MoodBadge mood={post.mood} />
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[#4C1D4F] bg-[#F1E9CC]/80 px-2.5 py-1 rounded-full">
                    {formatRs(post.budget)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setReportTarget(post);
                      setReportReason('');
                      setReportError('');
                    }}
                    aria-label="Report post"
                    title="Report post"
                    className="w-7 h-7 rounded-full text-[#4C1D4F]/45 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                  </button>
                </div>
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

              {post.is_mine ? (
                <div className="mt-1 py-2.5 px-4 rounded-full bg-[#F1E9CC]/60 text-[#4C1D4F] text-xs font-semibold text-center">
                  Your anonymous post
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openCheerPanel(post)}
                  className="mt-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#4C1D4F] text-white text-xs font-semibold hover:bg-[#38133A] transition-colors cursor-pointer"
                >
                  <Gift className="w-3.5 h-3.5" />
                  Cheer them up
                </button>
              )}
            </article>
          ))}
        </div>
      )}

      {/* "Cheer them up" package builder drawer */}
      {activePost && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close package builder"
            onClick={() => setActivePost(null)}
            className="absolute inset-0 bg-[#4C1D4F]/40 backdrop-blur-[2px] cursor-pointer"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Build a surprise package"
            className="relative z-10 w-full max-w-lg bg-[#FBF8F1] h-full shadow-2xl flex flex-col border-l border-[#4C1D4F]/10"
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#F1E9CC] border-b border-[#4C1D4F]/10">
              <div>
                <h2 className="text-lg font-bold text-[#4C1D4F]">
                  Cheer them up 🎁
                </h2>
                <p className="text-xs text-[#4C1D4F]/70">
                  Pick 1–5 items within {formatRs(activePost.budget)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                aria-label="Close"
                className="w-9 h-9 rounded-full bg-white text-[#4C1D4F] flex items-center justify-center hover:bg-[#4C1D4F] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSendPackage}
              className="flex-1 flex flex-col overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                <div className="bg-white rounded-2xl p-4 border border-[#4C1D4F]/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <MoodBadge mood={activePost.mood} />
                    <span className="text-xs font-bold text-[#4C1D4F]">
                      Budget: {formatRs(activePost.budget)}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4C1D4F]/85">
                    &ldquo;{activePost.message}&rdquo;
                  </p>
                </div>

                {configured && !userId && (
                  <div className="bg-[#F1E9CC]/80 rounded-2xl p-3 text-xs text-[#4C1D4F] flex items-center justify-between gap-2">
                    <span>Log in to send this surprise package.</span>
                    <Link
                      href="/account?next=/moods"
                      className="font-bold underline shrink-0"
                    >
                      Log in
                    </Link>
                  </div>
                )}

                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65">
                    Choose items ({totalSelectedCount}/5)
                  </p>
                  {availableProducts.map((product) => {
                    const qty = bundleQty[product.id] ?? 0;
                    return (
                      <div
                        key={product.id}
                        className={`bg-white rounded-2xl p-2.5 flex items-center gap-3 border transition-colors ${
                          qty > 0
                            ? 'border-[#4C1D4F] shadow-sm'
                            : 'border-[#4C1D4F]/10'
                        }`}
                      >
                        <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-[#FBF8F1]">
                          <ProductImage product={product} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#4C1D4F] truncate">
                            {product.name}
                          </p>
                          <p className="text-xs font-bold text-[#4C1D4F]/70">
                            {formatRs(product.price)}
                          </p>
                        </div>
                        <div className="inline-flex items-center gap-1 rounded-full bg-[#F1E9CC]/70 px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() => adjustBundleItem(product.id, -1)}
                            disabled={qty === 0}
                            aria-label={`Remove ${product.name}`}
                            className="w-6 h-6 rounded-full bg-white text-[#4C1D4F] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold text-[#4C1D4F]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustBundleItem(product.id, 1)}
                            aria-label={`Add ${product.name}`}
                            className="w-6 h-6 rounded-full bg-white text-[#4C1D4F] flex items-center justify-center hover:bg-[#4C1D4F] hover:text-white transition-colors cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="rec-note"
                    className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65"
                  >
                    Encouraging note
                  </label>
                  <p className="text-[11px] text-[#4C1D4F]/65">
                    Don&apos;t share your name, phone number or address.
                  </p>
                  <textarea
                    id="rec-note"
                    rows={3}
                    maxLength={300}
                    value={note}
                    onChange={(e) => {
                      setNote(e.target.value);
                      if (showBundleCrisis) setShowBundleCrisis(false);
                    }}
                    placeholder="Write a warm, anonymous message to go inside their box..."
                    className="w-full rounded-2xl bg-white border border-[#4C1D4F]/15 px-3.5 py-2.5 text-sm text-[#4C1D4F] placeholder:text-[#4C1D4F]/45 focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30 resize-none"
                  />
                </div>

                {showBundleCrisis && (
                  <CrisisSupportCard
                    onDismiss={() => setShowBundleCrisis(false)}
                  />
                )}

                {bundleError && (
                  <p className="text-xs font-semibold text-rose-700 bg-rose-50 px-3.5 py-2 rounded-xl border border-rose-200">
                    {bundleError}
                  </p>
                )}
              </div>

              <div className="p-5 bg-white border-t border-[#4C1D4F]/10 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#4C1D4F]/75">
                    Package total / budget
                  </span>
                  <span
                    className={`font-extrabold ${
                      overBudget ? 'text-rose-600' : 'text-[#4C1D4F]'
                    }`}
                  >
                    {formatRs(bundleTotal)} / {formatRs(activePost.budget)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#F1E9CC] overflow-hidden">
                  <div
                    className={`h-full transition-all rounded-full ${
                      overBudget ? 'bg-rose-500' : 'bg-[#4C1D4F]'
                    }`}
                    style={{
                      width: `${Math.min(100, (bundleTotal / activePost.budget) * 100)}%`,
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={
                    sendingBundle ||
                    overBudget ||
                    totalSelectedCount === 0 ||
                    (configured && !userId)
                  }
                  className="w-full py-3 px-5 rounded-full bg-[#4C1D4F] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#38133A] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {sendingBundle ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  Send Surprise Package
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close report modal"
            onClick={() => setReportTarget(null)}
            className="absolute inset-0 bg-[#4C1D4F]/40 backdrop-blur-[2px] cursor-pointer"
          />
          <form
            onSubmit={handleReportSubmit}
            role="dialog"
            aria-modal="true"
            aria-label="Report post"
            className="relative z-10 w-full max-w-md bg-white rounded-[28px] p-6 shadow-2xl border border-[#4C1D4F]/10 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#4C1D4F]">
                Report this post
              </h3>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-[#FBF8F1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#4C1D4F]/70">
              Let our admin know why this post should be reviewed.
            </p>
            <textarea
              required
              minLength={3}
              maxLength={300}
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="e.g. Contains personal info, spam, or inappropriate text..."
              className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-3.5 py-2.5 text-sm text-[#4C1D4F] focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30 resize-none"
            />
            {reportError && (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 px-3 py-2 rounded-xl border border-rose-200">
                {reportError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-[#4C1D4F] bg-[#F1E9CC]/60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reporting}
                className="px-5 py-2 rounded-full text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {reporting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

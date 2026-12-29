'use client';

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
} from 'lucide-react';
import { MOCK_MOOD_BOARD, MOCK_PRODUCTS } from '@/data/mock';
import {
  MOOD_META,
  formatRs,
  type MoodBoardItem,
  type MoodType,
} from '@/lib/types';
import { MoodBadge } from '@/components/MoodBadge';
import { ProductImage } from '@/components/ProductImage';
import { EmptyState } from '@/components/EmptyState';
import { useToastStore } from '@/store/toast';

const MOOD_LIST = Object.keys(MOOD_META) as MoodType[];

export default function MoodsPage() {
  const showToast = useToastStore((s) => s.showToast);

  // Local mock state so Phase 1 is fully interactive
  const [posts, setPosts] = useState<MoodBoardItem[]>(MOCK_MOOD_BOARD);
  const [filterMood, setFilterMood] = useState<'all' | MoodType>('all');

  // Post a mood form state
  const [mood, setMood] = useState<MoodType>('stressed');
  const [message, setMessage] = useState('');
  const [budget, setBudget] = useState(500);
  const [prefsInput, setPrefsInput] = useState('');
  const [formError, setFormError] = useState('');

  // "Cheer them up" package builder panel
  const [activePost, setActivePost] = useState<MoodBoardItem | null>(null);
  const [bundleQty, setBundleQty] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');
  const [bundleError, setBundleError] = useState('');

  // Report modal state
  const [reportTarget, setReportTarget] = useState<MoodBoardItem | null>(null);
  const [reportReason, setReportReason] = useState('');

  const visiblePosts = useMemo(() => {
    if (filterMood === 'all') return posts;
    return posts.filter((p) => p.mood === filterMood);
  }, [posts, filterMood]);

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const trimmed = message.trim();
    if (trimmed.length < 10 || trimmed.length > 300) {
      setFormError('Please write a message between 10 and 300 characters.');
      return;
    }
    if (budget < 100 || budget > 5000) {
      setFormError('Budget must be between Rs. 100 and Rs. 5000.');
      return;
    }
    const prefs = prefsInput
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 5);

    const newPost: MoodBoardItem = {
      id: `local-${Date.now()}`,
      mood,
      message: trimmed,
      budget,
      preferences: prefs.length > 0 ? prefs : ['surprise'],
      created_at: new Date().toISOString(),
      is_mine: true,
    };

    setPosts((prev) => [newPost, ...prev]);
    setMessage('');
    setPrefsInput('');
    setBudget(500);
    showToast('Your anonymous mood is now on the board! (Mock preview)');
  };

  const openCheerPanel = (post: MoodBoardItem) => {
    setActivePost(post);
    setBundleQty({});
    setNote('');
    setBundleError('');
  };

  const selectedEntries = useMemo(() => {
    return Object.entries(bundleQty)
      .filter(([, q]) => q > 0)
      .map(([id, quantity]) => ({
        product: MOCK_PRODUCTS.find((p) => p.id === id)!,
        quantity,
      }))
      .filter((e) => e.product);
  }, [bundleQty]);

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
      const next = Math.max(0, Math.min(5, current + delta));
      const newTotalCount =
        Object.values(prev).reduce((s, v) => s + v, 0) - current + next;
      if (newTotalCount > 5) {
        setBundleError('You can pick up to 5 items in a surprise package.');
        return prev;
      }
      return { ...prev, [productId]: next };
    });
  };

  const handleSendPackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePost) return;
    setBundleError('');
    if (totalSelectedCount < 1 || totalSelectedCount > 5) {
      setBundleError('Pick 1 to 5 products for the package.');
      return;
    }
    if (bundleTotal > activePost.budget) {
      setBundleError(
        `This package is over budget (${formatRs(activePost.budget)}). Remove an item to continue.`,
      );
      return;
    }
    if (note.trim().length < 1 || note.trim().length > 300) {
      setBundleError('Please include a short encouraging note (1–300 chars).');
      return;
    }

    showToast('Surprise package sent! (Mock preview — wired in Phase 3)');
    setActivePost(null);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reportReason.trim().length < 3) return;
    showToast('Report submitted for admin review. (Mock preview)', 'info');
    setReportTarget(null);
    setReportReason('');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4C1D4F]">
          Mood Board
        </h1>
        <p className="text-sm sm:text-base text-[#4C1D4F]/75 mt-1">
          Every post is completely anonymous. Share how you feel, or build a
          surprise package to brighten someone&apos;s day.
        </p>
      </div>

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

        <form onSubmit={handleCreatePost} className="space-y-4">
          {/* Mood selector */}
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
                onChange={(e) => setMessage(e.target.value)}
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

          {formError && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 px-4 py-2 rounded-xl border border-rose-200">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#4C1D4F]/60">
              Phase 1 mock mode: login & server safety filters are wired in Phases
              2–3.
            </p>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#4C1D4F] text-white font-semibold text-sm hover:bg-[#38133A] transition-colors shadow-sm cursor-pointer"
            >
              <Send className="w-4 h-4" />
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
                {/* Original mood summary */}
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

                {/* Product picker */}
                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65">
                    Choose items ({totalSelectedCount}/5)
                  </p>
                  {MOCK_PRODUCTS.map((product) => {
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

                {/* Short note */}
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
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Write a warm, anonymous message to go inside their box..."
                    className="w-full rounded-2xl bg-white border border-[#4C1D4F]/15 px-3.5 py-2.5 text-sm text-[#4C1D4F] placeholder:text-[#4C1D4F]/45 focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30 resize-none"
                  />
                </div>

                {bundleError && (
                  <p className="text-xs font-semibold text-rose-600 bg-rose-50 px-3.5 py-2 rounded-xl border border-rose-200">
                    {bundleError}
                  </p>
                )}
              </div>

              {/* Sticky footer */}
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
                  disabled={overBudget || totalSelectedCount === 0}
                  className="w-full py-3 px-5 rounded-full bg-[#4C1D4F] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#38133A] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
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
                className="px-5 py-2 rounded-full text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

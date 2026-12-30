'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import {
  LogOut,
  Shield,
  Package,
  Send,
  HeartHandshake,
  Check,
  X,
  ShoppingBag,
  Loader2,
  Flag,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/lib/auth';
import { reportSchema } from '@/lib/validation';
import {
  DELIVERY_FEE,
  formatRs,
  type MoodPost,
  type Order,
  type Recommendation,
} from '@/lib/types';
import { MoodBadge } from '@/components/MoodBadge';
import { ProductImage } from '@/components/ProductImage';
import { EmptyState } from '@/components/EmptyState';
import { SupabaseBanner } from '@/components/SupabaseBanner';
import { useToastStore } from '@/store/toast';

type AccountTab = 'received' | 'sent' | 'orders';

const ORDER_STATUS_BADGE: Record<string, string> = {
  placed: 'bg-amber-100 text-amber-900',
  packed: 'bg-sky-100 text-sky-900',
  shipped: 'bg-indigo-100 text-indigo-900',
  delivered: 'bg-emerald-100 text-emerald-900',
  cancelled: 'bg-rose-100 text-rose-900',
};

interface AccountClientProps {
  configured: boolean;
  user: { id: string; email: string | null } | null;
  profile: Profile | null;
  initialMyPosts: MoodPost[];
  initialReceivedRecs: Recommendation[];
  initialSentRecs: Recommendation[];
  moodLoadError: string | null;
  initialOrders: Order[];
  ordersLoadError: string | null;
}

export function AccountClient({
  configured,
  user,
  profile,
  initialMyPosts,
  initialReceivedRecs,
  initialSentRecs,
  moodLoadError,
  initialOrders,
  ordersLoadError,
}: AccountClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');
  const showToast = useToastStore((s) => s.showToast);

  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [tab, setTab] = useState<AccountTab>('received');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [myPosts, setMyPosts] = useState<MoodPost[]>(initialMyPosts);
  const [receivedRecs, setReceivedRecs] =
    useState<Recommendation[]>(initialReceivedRecs);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Report package modal
  const [reportRecId, setReportRecId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportError, setReportError] = useState('');
  const [reporting, setReporting] = useState(false);

  const safeNext =
    nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')
      ? nextPath
      : null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');

    if (!configured) {
      setAuthError(
        'Supabase is not configured yet. Add your Supabase keys to .env.local first.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      if (authMode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setAuthError(error.message);
          return;
        }
        showToast('Welcome back!');
        if (safeNext) {
          router.push(safeNext);
        }
        router.refresh();
      } else {
        if (displayName.trim().length < 2) {
          setAuthError('Please enter a display name (at least 2 characters).');
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              display_name: displayName.trim(),
            },
          },
        });
        if (error) {
          setAuthError(error.message);
          return;
        }
        if (!data.session) {
          setAuthInfo(
            'Account created! Please check your email to confirm your account (or disable email confirmation in Supabase Auth settings for the demo).',
          );
          return;
        }
        showToast('Account created and signed in!');
        if (safeNext) {
          router.push(safeNext);
        }
        router.refresh();
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Something went wrong.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        showToast(error.message, 'error');
        return;
      }
      showToast('Signed out', 'info');
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleClosePost = async (postId: string) => {
    if (!configured) {
      setMyPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, status: 'closed' } : p)),
      );
      showToast('Mood post closed (preview).');
      return;
    }

    setBusyId(postId);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('mood_posts')
        .update({ status: 'closed' })
        .eq('id', postId);

      if (error) {
        showToast(error.message, 'error');
        return;
      }
      setMyPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, status: 'closed' } : p)),
      );
      showToast('Mood post closed.');
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeclineRec = async (recId: string) => {
    if (!configured) {
      setReceivedRecs((prev) =>
        prev.map((r) => (r.id === recId ? { ...r, status: 'declined' } : r)),
      );
      showToast('Package declined (preview).', 'info');
      return;
    }

    setBusyId(recId);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc('decline_recommendation', {
        p_id: recId,
      });

      if (error) {
        showToast(error.message, 'error');
        return;
      }
      setReceivedRecs((prev) =>
        prev.map((r) => (r.id === recId ? { ...r, status: 'declined' } : r)),
      );
      showToast('Package declined.', 'info');
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleReportPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportRecId) return;
    setReportError('');

    const parsed = reportSchema.safeParse({ reason: reportReason });
    if (!parsed.success) {
      setReportError(parsed.error.issues[0]?.message ?? 'Invalid reason.');
      return;
    }

    if (!configured || !user) {
      showToast('Report submitted (preview).', 'info');
      setReportRecId(null);
      setReportReason('');
      return;
    }

    setReporting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('reports').insert({
        reporter_id: user.id,
        recommendation_id: reportRecId,
        reason: parsed.data.reason,
      });
      if (error) {
        setReportError(error.message);
        return;
      }
      showToast('Package reported for admin review.', 'info');
      setReportRecId(null);
      setReportReason('');
    } finally {
      setReporting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-4 sm:py-6 space-y-4">
        {!configured && (
          <SupabaseBanner context="auth requires Supabase env vars" />
        )}

        <div className="bg-white rounded-[32px] p-6 sm:p-8 shadow-sm border border-[#4C1D4F]/10 space-y-6">
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#4C1D4F]">
              {authMode === 'login' ? 'Welcome back' : 'Create account'}
            </h1>
            <p className="text-sm text-[#4C1D4F]/70">
              {authMode === 'login'
                ? 'Log in to view your moods, surprise packages, and orders.'
                : 'Sign up to post anonymously and cheer up strangers.'}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-full bg-[#F1E9CC]/70">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
                setAuthInfo('');
              }}
              className={`py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                authMode === 'login'
                  ? 'bg-[#4C1D4F] text-white'
                  : 'text-[#4C1D4F]'
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setAuthError('');
                setAuthInfo('');
              }}
              className={`py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                authMode === 'signup'
                  ? 'bg-[#4C1D4F] text-white'
                  : 'text-[#4C1D4F]'
              }`}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'signup' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="display-name"
                  className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65"
                >
                  Display name (private)
                </label>
                <input
                  id="display-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-3 text-sm text-[#4C1D4F] focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65"
              >
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-3 text-sm text-[#4C1D4F] focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="auth-password"
                className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={
                  authMode === 'login' ? 'current-password' : 'new-password'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-3 text-sm text-[#4C1D4F] focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30"
              />
            </div>

            {authError && (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 px-4 py-2.5 rounded-xl border border-rose-200">
                {authError}
              </p>
            )}

            {authInfo && (
              <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-4 py-2.5 rounded-xl border border-emerald-200">
                {authInfo}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[#4C1D4F] text-white font-semibold text-sm hover:bg-[#38133A] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {authMode === 'login' ? 'Log in' : 'Create account'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const isAdmin = profile?.role === 'admin';
  const greetingName =
    profile?.display_name || user.email?.split('@')[0] || 'Friend';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4C1D4F]">
            Account
          </h1>
          <p className="text-sm text-[#4C1D4F]/75 mt-1">
            Signed in as{' '}
            <span className="font-semibold text-[#4C1D4F]">{greetingName}</span>
            {user.email ? ` (${user.email})` : ''} · Role:{' '}
            <span className="font-semibold capitalize">
              {profile?.role ?? 'customer'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#4C1D4F] border border-[#4C1D4F]/20 text-xs font-bold hover:bg-[#4C1D4F] hover:text-white transition-colors shadow-sm"
            >
              <Shield className="w-3.5 h-3.5" />
              Admin Panel
            </Link>
          )}
          <button
            type="button"
            disabled={submitting}
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#4C1D4F]/80 border border-[#4C1D4F]/15 text-xs font-semibold hover:text-rose-600 transition-colors cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-3.5 h-3.5" />
            Log out
          </button>
        </div>
      </div>

      {moodLoadError && (
        <div className="bg-rose-50 text-rose-700 border border-rose-200 rounded-2xl px-4 py-3 text-xs font-semibold">
          Could not load your moods: {moodLoadError}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            id: 'received' as AccountTab,
            label: 'My moods & packages received',
            icon: HeartHandshake,
          },
          { id: 'sent' as AccountTab, label: 'Packages sent', icon: Send },
          { id: 'orders' as AccountTab, label: 'Orders', icon: Package },
        ].map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4C1D4F] text-white shadow-sm'
                  : 'bg-white text-[#4C1D4F] hover:bg-[#F1E9CC]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: My moods & packages received */}
      {tab === 'received' && (
        <div className="space-y-5">
          {myPosts.length === 0 ? (
            <EmptyState
              emoji="💭"
              title="No moods posted yet"
              description="Share how you feel anonymously and strangers will curate a package for you."
              action={
                <Link
                  href="/moods"
                  className="px-5 py-2.5 rounded-full bg-[#4C1D4F] text-white text-sm font-semibold"
                >
                  Post a mood
                </Link>
              }
            />
          ) : (
            myPosts.map((post) => {
              const recs = receivedRecs.filter(
                (r) => r.mood_post_id === post.id,
              );
              return (
                <section
                  key={post.id}
                  className="bg-white rounded-[30px] p-5 sm:p-6 shadow-sm border border-[#4C1D4F]/10 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <MoodBadge mood={post.mood} />
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#F1E9CC]/80 text-[#4C1D4F]">
                          Budget: {formatRs(post.budget)}
                        </span>
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${
                            post.status === 'open'
                              ? 'bg-emerald-100 text-emerald-900'
                              : post.status === 'purchased'
                                ? 'bg-indigo-100 text-indigo-900'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {post.status}
                        </span>
                      </div>
                      <p className="text-sm text-[#4C1D4F]/85 leading-relaxed">
                        &ldquo;{post.message}&rdquo;
                      </p>
                    </div>
                    {post.status === 'open' && (
                      <button
                        type="button"
                        disabled={busyId === post.id}
                        onClick={() => handleClosePost(post.id)}
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#4C1D4F]/75 bg-[#FBF8F1] border border-[#4C1D4F]/15 hover:text-rose-600 disabled:opacity-50 cursor-pointer"
                      >
                        {busyId === post.id ? 'Closing...' : 'Close post'}
                      </button>
                    )}
                  </div>

                  <div className="space-y-3 pt-2 border-t border-[#4C1D4F]/10">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/60">
                      Packages received ({recs.length})
                    </p>
                    {recs.length === 0 ? (
                      <p className="text-xs text-[#4C1D4F]/60 italic">
                        Waiting for a kind stranger to build a surprise box...
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {recs.map((rec) => {
                          const itemsSubtotal = rec.items.reduce(
                            (sum, item) =>
                              sum + (item.product?.price ?? 0) * item.quantity,
                            0,
                          );
                          return (
                            <div
                              key={rec.id}
                              className="rounded-2xl bg-[#FBF8F1] p-4 border border-[#4C1D4F]/10 space-y-3 flex flex-col"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#4C1D4F]">
                                  🎁 Surprise Package
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full capitalize ${
                                      rec.status === 'pending'
                                        ? 'bg-amber-100 text-amber-900'
                                        : rec.status === 'accepted'
                                          ? 'bg-emerald-100 text-emerald-900'
                                          : 'bg-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {rec.status}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReportRecId(rec.id);
                                      setReportReason('');
                                      setReportError('');
                                    }}
                                    aria-label="Report package"
                                    title="Report package"
                                    className="w-6 h-6 rounded-full text-[#4C1D4F]/45 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                                  >
                                    <Flag className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                              <p className="text-xs text-[#4C1D4F]/80 italic bg-white rounded-xl p-3 border border-[#4C1D4F]/5">
                                &ldquo;{rec.note}&rdquo;
                              </p>
                              <div className="space-y-2 flex-1">
                                {rec.items.map(
                                  (item) =>
                                    item.product && (
                                      <div
                                        key={item.product_id}
                                        className="flex items-center gap-2.5 text-xs"
                                      >
                                        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-white">
                                          <ProductImage product={item.product} />
                                        </div>
                                        <span className="flex-1 font-semibold text-[#4C1D4F] truncate">
                                          {item.quantity} × {item.product.name}
                                        </span>
                                        <span className="font-bold text-[#4C1D4F]">
                                          {formatRs(
                                            item.product.price * item.quantity,
                                          )}
                                        </span>
                                      </div>
                                    ),
                                )}
                              </div>
                              <div className="pt-2 border-t border-[#4C1D4F]/10 text-xs font-bold text-[#4C1D4F]">
                                Items: {formatRs(itemsSubtotal)} (+{' '}
                                {formatRs(DELIVERY_FEE)} delivery)
                              </div>
                              {rec.status === 'pending' &&
                                post.status === 'open' && (
                                  <div className="flex gap-2">
                                    <Link
                                      href={`/checkout?rec=${rec.id}`}
                                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[#4C1D4F] text-white text-xs font-semibold hover:bg-[#38133A] transition-colors"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      Buy this package
                                    </Link>
                                    <button
                                      type="button"
                                      disabled={busyId === rec.id}
                                      onClick={() => handleDeclineRec(rec.id)}
                                      className="inline-flex items-center justify-center gap-1 py-2.5 px-4 rounded-full bg-white text-[#4C1D4F]/75 border border-[#4C1D4F]/15 text-xs font-semibold hover:text-rose-600 disabled:opacity-50 cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      {busyId === rec.id
                                        ? 'Declining...'
                                        : 'Decline'}
                                    </button>
                                  </div>
                                )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Packages sent */}
      {tab === 'sent' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {initialSentRecs.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState
                emoji="💌"
                title="No packages sent yet"
                description="Visit the Mood Board to cheer up a stranger with a thoughtful surprise box."
                action={
                  <Link
                    href="/moods"
                    className="px-5 py-2.5 rounded-full bg-[#4C1D4F] text-white text-sm font-semibold"
                  >
                    Open Mood Board
                  </Link>
                }
              />
            </div>
          ) : (
            initialSentRecs.map((rec) => {
              const itemsSubtotal = rec.items.reduce(
                (sum, item) => sum + (item.product?.price ?? 0) * item.quantity,
                0,
              );
              return (
                <article
                  key={rec.id}
                  className="bg-white rounded-[28px] p-5 shadow-sm border border-[#4C1D4F]/10 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#4C1D4F]">
                      🎁 Package sent
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full capitalize ${
                        rec.status === 'accepted'
                          ? 'bg-emerald-100 text-emerald-900'
                          : rec.status === 'pending'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#4C1D4F]/80 italic bg-[#FBF8F1] rounded-xl p-3">
                    &ldquo;{rec.note}&rdquo;
                  </p>
                  <div className="space-y-2">
                    {rec.items.map(
                      (item) =>
                        item.product && (
                          <div
                            key={item.product_id}
                            className="flex items-center gap-2.5 text-xs"
                          >
                            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[#FBF8F1]">
                              <ProductImage product={item.product} />
                            </div>
                            <span className="flex-1 font-semibold text-[#4C1D4F]">
                              {item.quantity} × {item.product.name}
                            </span>
                            <span className="font-bold text-[#4C1D4F]">
                              {formatRs(item.product.price * item.quantity)}
                            </span>
                          </div>
                        ),
                    )}
                  </div>
                  <p className="pt-2 border-t border-[#4C1D4F]/10 text-xs font-bold text-[#4C1D4F] text-right">
                    Total items value: {formatRs(itemsSubtotal)}
                  </p>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Tab 3: Orders */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {ordersLoadError && (
            <div className="bg-rose-50 text-rose-700 border border-rose-200 rounded-2xl px-4 py-3 text-xs font-semibold">
              Could not load your orders: {ordersLoadError}
            </div>
          )}
          {initialOrders.length === 0 ? (
            <EmptyState
              emoji="📦"
              title="No orders yet"
              description="Orders you pay for via eSewa will appear right here."
              action={
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#4C1D4F] text-white text-sm font-semibold"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Browse Shop
                </Link>
              }
            />
          ) : (
            initialOrders.map((order) => (
              <article
                key={order.id}
                className="bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-[#4C1D4F]/10 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-[#4C1D4F]">
                      Order #{order.id.slice(-4).toUpperCase()}
                      {order.recommendation_id && (
                        <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-[#F1E9CC] text-[#4C1D4F]">
                          🎁 Mood package
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#4C1D4F]/60 mt-0.5">
                      Ref: {order.payment_ref ?? 'Pending'} ·{' '}
                      {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full capitalize ${
                        order.payment_status === 'paid'
                          ? 'bg-emerald-100 text-emerald-900'
                          : order.payment_status === 'failed'
                            ? 'bg-rose-100 text-rose-900'
                            : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {order.payment_status}
                    </span>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full capitalize ${
                        ORDER_STATUS_BADGE[order.order_status] ??
                        'bg-slate-100 text-slate-800'
                      }`}
                    >
                      {order.order_status}
                    </span>
                  </div>
                </div>
                <div className="space-y-2 border-t border-b border-[#4C1D4F]/10 py-3">
                  {order.items.map(
                    (item) =>
                      item.product && (
                        <div
                          key={item.product_id}
                          className="flex items-center gap-3 text-sm"
                        >
                          <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 bg-[#FBF8F1]">
                            <ProductImage product={item.product} />
                          </div>
                          <span className="flex-1 font-semibold text-[#4C1D4F] truncate">
                            {item.quantity} × {item.product.name}
                          </span>
                          <span className="font-bold text-[#4C1D4F]">
                            {formatRs(item.unit_price * item.quantity)}
                          </span>
                        </div>
                      ),
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <p className="text-[#4C1D4F]/70">
                    Deliver to:{' '}
                    <span className="font-medium text-[#4C1D4F]">
                      {order.address}
                    </span>
                  </p>
                  <p className="font-extrabold text-[#4C1D4F] text-base">
                    Total: {formatRs(order.total)}
                  </p>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Report package modal */}
      {reportRecId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close report modal"
            onClick={() => setReportRecId(null)}
            className="absolute inset-0 bg-[#4C1D4F]/40 backdrop-blur-[2px] cursor-pointer"
          />
          <form
            onSubmit={handleReportPackage}
            role="dialog"
            aria-modal="true"
            aria-label="Report package"
            className="relative z-10 w-full max-w-md bg-white rounded-[28px] p-6 shadow-2xl border border-[#4C1D4F]/10 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#4C1D4F]">
                Report this package
              </h3>
              <button
                type="button"
                onClick={() => setReportRecId(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-[#FBF8F1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#4C1D4F]/70">
              Let our admin know why this package note should be reviewed.
            </p>
            <textarea
              required
              minLength={3}
              maxLength={300}
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="e.g. Contains personal info, spam, or inappropriate message..."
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
                onClick={() => setReportRecId(null)}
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

'use client';

import Link from 'next/link';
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
} from 'lucide-react';
import {
  MOCK_MY_POSTS,
  MOCK_ORDERS,
  MOCK_RECEIVED_RECOMMENDATIONS,
  MOCK_SENT_RECOMMENDATIONS,
} from '@/data/mock';
import {
  DELIVERY_FEE,
  formatRs,
  type MoodPost,
  type Recommendation,
} from '@/lib/types';
import { MoodBadge } from '@/components/MoodBadge';
import { ProductImage } from '@/components/ProductImage';
import { EmptyState } from '@/components/EmptyState';
import { useToastStore } from '@/store/toast';

type AccountTab = 'received' | 'sent' | 'orders';

const ORDER_STATUS_BADGE: Record<string, string> = {
  placed: 'bg-amber-100 text-amber-900',
  packed: 'bg-sky-100 text-sky-900',
  shipped: 'bg-indigo-100 text-indigo-900',
  delivered: 'bg-emerald-100 text-emerald-900',
  cancelled: 'bg-rose-100 text-rose-900',
};

export default function AccountPage() {
  const showToast = useToastStore((s) => s.showToast);

  // Phase 1 mock session toggle so reviewer can preview both logged-out and logged-in states
  const [signedIn, setSignedIn] = useState(true);
  const [isAdminPreview, setIsAdminPreview] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [tab, setTab] = useState<AccountTab>('received');

  const [myPosts, setMyPosts] = useState<MoodPost[]>(MOCK_MY_POSTS);
  const [receivedRecs, setReceivedRecs] = useState<Recommendation[]>(
    MOCK_RECEIVED_RECOMMENDATIONS,
  );

  // Auth form fields (mock)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSignedIn(true);
    showToast(
      authMode === 'login'
        ? 'Signed in (mock preview)'
        : 'Account created (mock preview)',
    );
  };

  const handleClosePost = (postId: string) => {
    setMyPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, status: 'closed' } : p)),
    );
    showToast('Mood post closed.');
  };

  const handleDeclineRec = (recId: string) => {
    setReceivedRecs((prev) =>
      prev.map((r) => (r.id === recId ? { ...r, status: 'declined' } : r)),
    );
    showToast('Package declined.', 'info');
  };

  if (!signedIn) {
    return (
      <div className="max-w-md mx-auto py-4 sm:py-8">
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
              onClick={() => setAuthMode('login')}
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
              onClick={() => setAuthMode('signup')}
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-3 text-sm text-[#4C1D4F] focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#4C1D4F] text-white font-semibold text-sm hover:bg-[#38133A] transition-colors cursor-pointer"
            >
              {authMode === 'login' ? 'Log in' : 'Create account'}
            </button>
          </form>

          <p className="text-[11px] text-center text-[#4C1D4F]/60">
            Phase 1 mock preview — real Supabase Auth connects in Phase 2.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4C1D4F]">
            Account
          </h1>
          <p className="text-sm text-[#4C1D4F]/75 mt-1">
            Signed in as{' '}
            <span className="font-semibold text-[#4C1D4F]">
              {displayName || 'Demo Customer'}
            </span>{' '}
            <span className="text-xs text-[#4C1D4F]/55">(Phase 1 preview)</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAdminPreview((v) => !v)}
            className="px-3.5 py-2 rounded-full bg-[#F1E9CC] text-[#4C1D4F] text-xs font-semibold cursor-pointer hover:bg-[#E7DCB6] transition-colors"
          >
            Role: {isAdminPreview ? 'Admin' : 'Customer'}
          </button>
          {isAdminPreview && (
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
            onClick={() => setSignedIn(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#4C1D4F]/80 border border-[#4C1D4F]/15 text-xs font-semibold hover:text-rose-600 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Log out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            id: 'received' as AccountTab,
            label: 'My moods & packages received',
            icon: HeartHandshake,
          },
          {
            id: 'sent' as AccountTab,
            label: 'Packages sent',
            icon: Send,
          },
          {
            id: 'orders' as AccountTab,
            label: 'Orders',
            icon: Package,
          },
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

      {/* Tab 1: My moods and packages received */}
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
                        onClick={() => handleClosePost(post.id)}
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#4C1D4F]/75 bg-[#FBF8F1] border border-[#4C1D4F]/15 hover:text-rose-600 cursor-pointer"
                      >
                        Close post
                      </button>
                    )}
                  </div>

                  {/* Received packages */}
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
                              <div className="pt-2 border-t border-[#4C1D4F]/10 flex items-center justify-between text-xs font-bold text-[#4C1D4F]">
                                <span>
                                  Items: {formatRs(itemsSubtotal)} (+{' '}
                                  {formatRs(DELIVERY_FEE)} delivery)
                                </span>
                              </div>
                              {rec.status === 'pending' && (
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
                                    onClick={() => handleDeclineRec(rec.id)}
                                    className="inline-flex items-center justify-center gap-1 py-2.5 px-4 rounded-full bg-white text-[#4C1D4F]/75 border border-[#4C1D4F]/15 text-xs font-semibold hover:text-rose-600 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    Decline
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
          {MOCK_SENT_RECOMMENDATIONS.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState
                emoji="💌"
                title="No packages sent yet"
                description="Visit the Mood Board to cheer up a stranger with a thoughtful surprise box."
              />
            </div>
          ) : (
            MOCK_SENT_RECOMMENDATIONS.map((rec) => {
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
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 capitalize">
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
          {MOCK_ORDERS.length === 0 ? (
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
            MOCK_ORDERS.map((order) => (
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
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 capitalize">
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
                    Deliver to: <span className="font-medium text-[#4C1D4F]">{order.address}</span>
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
    </div>
  );
}

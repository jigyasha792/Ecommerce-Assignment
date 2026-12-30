'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Lock,
  ArrowLeft,
  Gift,
  ShoppingBag,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { useCartStore } from '@/store/cart';
import { useToastStore } from '@/store/toast';
import { useIsClient } from '@/lib/use-is-client';
import { checkoutSchema } from '@/lib/validation';
import { DELIVERY_FEE, formatRs, type Recommendation } from '@/lib/types';
import { ProductImage } from '@/components/ProductImage';
import { EmptyState } from '@/components/EmptyState';
import { SupabaseBanner } from '@/components/SupabaseBanner';

interface CheckoutClientProps {
  configured: boolean;
  recId: string | null;
  statusParam: string | null;
  modeParam: string | null;
  recommendation: Recommendation | null;
  recommendationError: string | null;
}

export function CheckoutClient({
  configured,
  recId,
  statusParam,
  modeParam,
  recommendation,
  recommendationError,
}: CheckoutClientProps) {
  const cartItems = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const showToast = useToastStore((s) => s.showToast);

  const mounted = useIsClient();
  const clearedRef = useRef(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [previewSuccess, setPreviewSuccess] = useState(false);

  const isRecMode = Boolean(recId) || modeParam === 'rec';

  useEffect(() => {
    if (statusParam === 'success' && modeParam !== 'rec' && !clearedRef.current) {
      clearedRef.current = true;
      clearCart();
    }
  }, [statusParam, modeParam, clearCart]);

  const resolvedStatus = previewSuccess
    ? 'success'
    : statusParam === 'success' || statusParam === 'failed'
      ? statusParam
      : null;

  if (resolvedStatus === 'success') {
    return (
      <div className="max-w-lg mx-auto py-8 text-center space-y-5">
        <div className="bg-white rounded-[32px] p-8 sm:p-10 shadow-sm border border-emerald-200 space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#4C1D4F]">
            Payment Complete!
          </h1>
          <p className="text-sm text-[#4C1D4F]/75 leading-relaxed">
            {isRecMode
              ? 'Your surprise package order has been verified and placed. Your regular cart was left untouched.'
              : 'Thank you for your order! Your payment has been verified and you can track your order anytime in your Account page.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/account"
              className="px-6 py-3 rounded-full bg-[#4C1D4F] text-white text-sm font-semibold hover:bg-[#38133A] transition-colors"
            >
              View Orders
            </Link>
            <Link
              href="/shop"
              className="px-6 py-3 rounded-full bg-[#F1E9CC] text-[#4C1D4F] text-sm font-semibold hover:bg-[#E7DCB6] transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (resolvedStatus === 'failed') {
    return (
      <div className="max-w-lg mx-auto py-8 text-center space-y-5">
        <div className="bg-white rounded-[32px] p-8 sm:p-10 shadow-sm border border-rose-200 space-y-4">
          <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <XCircle className="w-9 h-9" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#4C1D4F]">
            Payment Not Completed
          </h1>
          <p className="text-sm text-[#4C1D4F]/75 leading-relaxed">
            Your eSewa payment was cancelled, tampered with, or could not be
            verified. Your order remains pending and you were not charged.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/checkout"
              className="px-6 py-3 rounded-full bg-[#4C1D4F] text-white text-sm font-semibold hover:bg-[#38133A]"
            >
              Try Again
            </Link>
            <Link
              href="/account"
              className="px-6 py-3 rounded-full bg-[#F1E9CC] text-[#4C1D4F] text-sm font-semibold"
            >
              Back to Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!mounted) {
    return (
      <div className="py-12 text-center text-sm font-medium text-[#4C1D4F]/70">
        Loading checkout...
      </div>
    );
  }

  if (recId && recommendationError) {
    return (
      <EmptyState
        emoji="🎁"
        title="Package unavailable"
        description={recommendationError}
        action={
          <Link
            href="/account"
            className="px-5 py-2.5 rounded-full bg-[#4C1D4F] text-white text-sm font-semibold"
          >
            Back to Account
          </Link>
        }
      />
    );
  }

  const lineItems =
    recId && recommendation
      ? recommendation.items
          .filter((i) => i.product)
          .map((i) => ({ product: i.product!, quantity: i.quantity }))
      : cartItems;

  if (lineItems.length === 0) {
    return (
      <EmptyState
        emoji="🛍️"
        title="Nothing to check out yet"
        description="Add items from the shop or choose a received surprise package from your account."
        action={
          <Link
            href="/shop"
            className="px-5 py-2.5 rounded-full bg-[#4C1D4F] text-white text-sm font-semibold"
          >
            Browse Shop
          </Link>
        }
      />
    );
  }

  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const total = subtotal + DELIVERY_FEE;

  const submitHiddenEsewaForm = (
    formUrl: string,
    fields: Record<string, string>,
  ) => {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = formUrl;
    form.style.display = 'none';

    for (const [key, value] of Object.entries(fields)) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = value;
      form.appendChild(input);
    }

    document.body.appendChild(form);
    form.submit();
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const parsed = checkoutSchema.safeParse({ fullName, phone, address });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid details.');
      return;
    }

    if (!configured) {
      if (!recId) clearCart();
      showToast('Simulated eSewa sandbox success (configure .env.local for live payment)');
      setPreviewSuccess(true);
      return;
    }

    setSubmitting(true);
    try {
      const payload = recId
        ? {
            recommendationId: recId,
            fullName: parsed.data.fullName,
            phone: parsed.data.phone,
            address: parsed.data.address,
          }
        : {
            items: cartItems.map((entry) => ({
              product_id: entry.product.id,
              quantity: entry.quantity,
            })),
            fullName: parsed.data.fullName,
            phone: parsed.data.phone,
            address: parsed.data.address,
          };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? 'Could not create order.');
        return;
      }

      showToast('Redirecting to eSewa sandbox...', 'info');
      submitHiddenEsewaForm(data.formUrl, data.fields);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Network error. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {!configured && (
        <SupabaseBanner context="live eSewa order creation requires Supabase + ESEWA_SECRET_KEY in .env.local" />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <Link
            href={recId ? '/account' : '/shop'}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4C1D4F]/70 hover:text-[#4C1D4F] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {recId ? 'Back to Account' : 'Back to Shop'}
          </Link>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4C1D4F]">
            Checkout
          </h1>
          <p className="text-sm text-[#4C1D4F]/75 mt-1 flex items-center gap-1.5">
            {recId ? (
              <>
                <Gift className="w-4 h-4" /> Buying a received surprise package
                (your regular cart stays untouched).
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" /> Buying items from your cart.
              </>
            )}
          </p>
        </div>
        <span className="self-start inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-xs font-semibold text-[#4C1D4F] border border-[#4C1D4F]/10 shadow-sm">
          <Lock className="w-3.5 h-3.5" /> eSewa ePay v2 Sandbox
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handlePaySubmit}
          className="lg:col-span-7 bg-white rounded-[32px] p-5 sm:p-7 shadow-sm border border-[#4C1D4F]/10 space-y-5"
        >
          <h2 className="text-xl font-bold text-[#4C1D4F]">Delivery Details</h2>
          <p className="text-xs text-[#4C1D4F]/65 -mt-3">
            Your name, phone, and address are kept private and are never shown
            to strangers on the Mood Board.
          </p>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="fullName"
                className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65"
              >
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-3 text-sm text-[#4C1D4F] focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="phone"
                className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65"
              >
                Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9806800001"
                className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-3 text-sm text-[#4C1D4F] focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="address"
                className="text-xs font-bold uppercase tracking-wide text-[#4C1D4F]/65"
              >
                Delivery Address
              </label>
              <textarea
                id="address"
                rows={3}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, area, city (demo only — no real delivery)"
                className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-3 text-sm text-[#4C1D4F] focus:outline-none focus:ring-2 focus:ring-[#4C1D4F]/30 resize-none"
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 px-4 py-2.5 rounded-xl border border-rose-200">
              {formError}
            </p>
          )}

          <div className="space-y-2.5 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 rounded-full bg-[#60BB46] hover:bg-[#52a33a] disabled:opacity-60 text-white font-bold text-sm sm:text-base shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
              {submitting
                ? 'Preparing eSewa...'
                : `Pay ${formatRs(total)} with eSewa`}
            </button>
            <p className="text-[11px] text-center text-[#4C1D4F]/60">
              Sandbox test wallet: ID <code>9806800001</code> · Password{' '}
              <code>Nepal@123</code> · Token <code>123456</code>
            </p>
          </div>
        </form>

        <aside className="lg:col-span-5 bg-white rounded-[32px] p-5 sm:p-6 shadow-sm border border-[#4C1D4F]/10 space-y-4">
          <h2 className="text-xl font-bold text-[#4C1D4F]">Order Summary</h2>

          {recId && recommendation && (
            <div className="rounded-2xl bg-[#F1E9CC]/60 p-3.5 text-xs text-[#4C1D4F] border border-[#4C1D4F]/10">
              <p className="font-bold mb-1">💌 Note from a stranger</p>
              <p className="italic">&ldquo;{recommendation.note}&rdquo;</p>
            </div>
          )}

          <div className="space-y-3">
            {lineItems.map(({ product, quantity }) => (
              <div key={product.id} className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-[#FBF8F1]">
                  <ProductImage product={product} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#4C1D4F] truncate">
                    {product.name}
                  </p>
                  <p className="text-xs text-[#4C1D4F]/65">
                    {quantity} × {formatRs(product.price)}
                  </p>
                </div>
                <p className="text-sm font-bold text-[#4C1D4F]">
                  {formatRs(product.price * quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="border-t border-[#4C1D4F]/10 pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#4C1D4F]/75">
              <span>Items subtotal</span>
              <span className="font-medium text-[#4C1D4F]">
                {formatRs(subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#4C1D4F]/75">
              <span>Delivery fee</span>
              <span className="font-medium text-[#4C1D4F]">
                {formatRs(DELIVERY_FEE)}
              </span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-[#4C1D4F] pt-2 border-t border-[#4C1D4F]/10">
              <span>Total amount</span>
              <span>{formatRs(total)}</span>
            </div>
          </div>
          <p className="text-[11px] text-[#4C1D4F]/55">
            Final prices & stock are re-verified on the server before payment.
          </p>
        </aside>
      </div>
    </div>
  );
}

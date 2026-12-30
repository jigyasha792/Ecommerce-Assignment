import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  checkEsewaTransactionStatus,
  decodeEsewaData,
  getEsewaConfig,
  parseEsewaAmount,
  verifyEsewaSignature,
} from '@/lib/esewa';

function redirectCheckout(
  request: NextRequest,
  status: 'success' | 'failed',
  extra?: Record<string, string>,
) {
  const url = new URL('/checkout', request.url);
  url.searchParams.set('status', status);
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      url.searchParams.set(k, v);
    }
  }
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return redirectCheckout(request, 'failed');
  }

  const { productCode, secretKey } = getEsewaConfig();
  if (!secretKey) {
    return redirectCheckout(request, 'failed');
  }

  // 1. Base64-decode `data` parameter
  const encodedData = request.nextUrl.searchParams.get('data');
  if (!encodedData) {
    return redirectCheckout(request, 'failed');
  }

  const payload = decodeEsewaData(encodedData);
  if (!payload) {
    return redirectCheckout(request, 'failed');
  }

  // 2. Rebuild HMAC-SHA256 signature from response's `signed_field_names` and compare safely
  if (!verifyEsewaSignature(payload, secretKey)) {
    return redirectCheckout(request, 'failed');
  }

  const transactionUuid = String(payload.transaction_uuid ?? '').trim();
  const receivedCode = String(payload.product_code ?? '').trim();
  const receivedAmount = parseEsewaAmount(payload.total_amount);
  const transactionCode = String(payload.transaction_code ?? '').trim();

  if (
    !transactionUuid ||
    receivedCode !== productCode ||
    !Number.isFinite(receivedAmount)
  ) {
    return redirectCheckout(request, 'failed');
  }

  // Load order from DB using server secret key
  const admin = createAdminClient();
  const { data: order, error: orderErr } = await admin
    .from('orders')
    .select('id, total, recommendation_id, payment_status')
    .eq('transaction_uuid', transactionUuid)
    .maybeSingle();

  if (orderErr || !order || Number(order.total) !== receivedAmount) {
    return redirectCheckout(request, 'failed');
  }

  // 3. Verify directly with eSewa transaction status API
  const statusCheck = await checkEsewaTransactionStatus({
    productCode,
    totalAmount: Number(order.total),
    transactionUuid,
  });

  if (
    !statusCheck ||
    statusCheck.status !== 'COMPLETE' ||
    parseEsewaAmount(statusCheck.total_amount) !== Number(order.total)
  ) {
    return redirectCheckout(request, 'failed');
  }

  // 4. Idempotent RPC — refreshing this URL will NOT decrement stock twice
  const paymentRef = String(
    statusCheck.ref_id || transactionCode || 'ESEWA-COMPLETE',
  );
  const { error: rpcErr } = await admin.rpc('mark_order_paid', {
    p_txn: transactionUuid,
    p_ref: paymentRef,
  });

  if (rpcErr) {
    return redirectCheckout(request, 'failed');
  }

  // 5. Redirect back to checkout confirmation
  return redirectCheckout(
    request,
    'success',
    order.recommendation_id ? { mode: 'rec' } : undefined,
  );
}

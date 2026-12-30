import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { buildEsewaFormFields } from '@/lib/esewa';
import { DELIVERY_FEE } from '@/lib/types';

const orderRequestSchema = z
  .object({
    items: z
      .array(
        z.object({
          product_id: z.string().uuid(),
          quantity: z.number().int().min(1).max(10),
        }),
      )
      .min(1)
      .max(20)
      .optional(),
    recommendationId: z.string().uuid().optional(),
    fullName: z.string().trim().min(2, 'Please enter your full name.').max(120),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{7,15}$/, 'Please enter a valid phone number.'),
    address: z
      .string()
      .trim()
      .min(5, 'Please enter your delivery address.')
      .max(300),
  })
  .refine(
    (data) => Boolean(data.items) !== Boolean(data.recommendationId),
    'Provide either cart items or a recommendationId.',
  );

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Supabase is not configured on this server.' },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = orderRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid order request.' },
      { status: 400 },
    );
  }

  // 1. Require authenticated user
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Please log in before placing an order.' },
      { status: 401 },
    );
  }

  const admin = createAdminClient();
  const { recommendationId, fullName, phone, address } = parsed.data;

  // 2. Resolve items & prices strictly from the database (never trust browser prices)
  let requestedItems: Array<{ product_id: string; quantity: number }> = [];

  if (recommendationId) {
    const { data: rec, error: recErr } = await admin
      .from('recommendations')
      .select(
        `
        id,
        status,
        mood_post_id,
        mood_post:mood_posts ( id, user_id, status ),
        recommendation_items ( product_id, quantity )
      `,
      )
      .eq('id', recommendationId)
      .maybeSingle();

    if (recErr || !rec) {
      return NextResponse.json(
        { error: 'Surprise package not found.' },
        { status: 404 },
      );
    }

    const moodPost = Array.isArray(rec.mood_post)
      ? rec.mood_post[0]
      : rec.mood_post;

    if (!moodPost || moodPost.user_id !== user.id) {
      return NextResponse.json(
        { error: 'You do not have permission to buy this package.' },
        { status: 403 },
      );
    }

    if (moodPost.status !== 'open' || rec.status !== 'pending') {
      return NextResponse.json(
        { error: 'This package is no longer available to purchase.' },
        { status: 409 },
      );
    }

    requestedItems = (rec.recommendation_items ?? []).map((ri) => ({
      product_id: ri.product_id as string,
      quantity: Number(ri.quantity),
    }));

    if (requestedItems.length === 0) {
      return NextResponse.json(
        { error: 'This package has no items.' },
        { status: 400 },
      );
    }
  } else {
    // Deduplicate cart items by product_id
    const merged = new Map<string, number>();
    for (const item of parsed.data.items ?? []) {
      const next = Math.min(10, (merged.get(item.product_id) ?? 0) + item.quantity);
      merged.set(item.product_id, next);
    }
    requestedItems = Array.from(merged.entries()).map(([product_id, quantity]) => ({
      product_id,
      quantity,
    }));
  }

  // 3. Load authoritative product rows & verify stock
  const productIds = requestedItems.map((i) => i.product_id);
  const { data: products, error: prodErr } = await admin
    .from('products')
    .select('id, name, price, stock, is_active')
    .in('id', productIds);

  if (prodErr || !products) {
    return NextResponse.json(
      { error: 'Failed to verify products from catalog.' },
      { status: 500 },
    );
  }

  const productMap = new Map(products.map((p) => [p.id as string, p]));

  let itemsSubtotal = 0;
  const orderItemsRows: Array<{
    product_id: string;
    quantity: number;
    unit_price: number;
  }> = [];

  for (const item of requestedItems) {
    const product = productMap.get(item.product_id);
    if (!product || !product.is_active) {
      return NextResponse.json(
        { error: 'One of the selected products is no longer available.' },
        { status: 400 },
      );
    }
    if (product.stock < item.quantity) {
      return NextResponse.json(
        { error: `${product.name} does not have enough stock.` },
        { status: 409 },
      );
    }

    const unitPrice = Number(product.price);
    itemsSubtotal += unitPrice * item.quantity;
    orderItemsRows.push({
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: unitPrice,
    });
  }

  const totalAmount = itemsSubtotal + DELIVERY_FEE;
  const transactionUuid = crypto.randomUUID();

  // 4. Sign eSewa payload before writing order so missing ESEWA_SECRET_KEY fails cleanly
  let esewaPayload: ReturnType<typeof buildEsewaFormFields>;
  try {
    esewaPayload = buildEsewaFormFields({
      amount: itemsSubtotal,
      deliveryFee: DELIVERY_FEE,
      totalAmount,
      transactionUuid,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Payment configuration error.',
      },
      { status: 503 },
    );
  }

  // 5. Insert order & order_items using server secret key
  const { data: order, error: orderErr } = await admin
    .from('orders')
    .insert({
      user_id: user.id,
      recommendation_id: recommendationId ?? null,
      total: totalAmount,
      delivery_fee: DELIVERY_FEE,
      full_name: fullName,
      phone,
      address,
      payment_status: 'pending',
      order_status: 'placed',
      transaction_uuid: transactionUuid,
    })
    .select('id')
    .single();

  if (orderErr || !order) {
    return NextResponse.json(
      { error: orderErr?.message ?? 'Could not create order.' },
      { status: 500 },
    );
  }

  const { error: itemsErr } = await admin.from('order_items').insert(
    orderItemsRows.map((row) => ({
      order_id: order.id,
      ...row,
    })),
  );

  if (itemsErr) {
    await admin.from('orders').delete().eq('id', order.id);
    return NextResponse.json(
      { error: 'Could not save order items.' },
      { status: 500 },
    );
  }

  return NextResponse.json({
    orderId: order.id,
    transactionUuid,
    formUrl: esewaPayload.formUrl,
    fields: esewaPayload.fields,
  });
}

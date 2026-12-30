import crypto from 'node:crypto';

export const DEFAULT_ESEWA_FORM_URL =
  'https://rc-epay.esewa.com.np/api/epay/main/v2/form';
export const DEFAULT_ESEWA_STATUS_URL =
  'https://rc.esewa.com.np/api/epay/transaction/status/';

export function getEsewaConfig() {
  const productCode = process.env.ESEWA_PRODUCT_CODE || 'EPAYTEST';
  const secretKey = process.env.ESEWA_SECRET_KEY || '';
  const formUrl = process.env.ESEWA_FORM_URL || DEFAULT_ESEWA_FORM_URL;
  const statusUrl = process.env.ESEWA_STATUS_URL || DEFAULT_ESEWA_STATUS_URL;
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  ).replace(/\/+$/, '');

  return { productCode, secretKey, formUrl, statusUrl, siteUrl };
}

export function signEsewaMessage(message: string, secretKey: string): string {
  return crypto
    .createHmac('sha256', secretKey)
    .update(message, 'utf8')
    .digest('base64');
}

export function buildEsewaFormFields(params: {
  amount: number;
  deliveryFee: number;
  totalAmount: number;
  transactionUuid: string;
}) {
  const { productCode, secretKey, formUrl, siteUrl } = getEsewaConfig();
  if (!secretKey) {
    throw new Error('ESEWA_SECRET_KEY is not configured on the server.');
  }

  const signedFieldNames = 'total_amount,transaction_uuid,product_code';
  const message = `total_amount=${params.totalAmount},transaction_uuid=${params.transactionUuid},product_code=${productCode}`;
  const signature = signEsewaMessage(message, secretKey);

  return {
    formUrl,
    fields: {
      amount: String(params.amount),
      tax_amount: '0',
      product_service_charge: '0',
      product_delivery_charge: String(params.deliveryFee),
      total_amount: String(params.totalAmount),
      transaction_uuid: params.transactionUuid,
      product_code: productCode,
      success_url: `${siteUrl}/api/payment/esewa/success`,
      failure_url: `${siteUrl}/api/payment/esewa/failure`,
      signed_field_names: signedFieldNames,
      signature,
    },
  };
}

export function parseEsewaAmount(value: unknown): number {
  const raw = String(value ?? '').replace(/,/g, '').trim();
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : NaN;
}

export function decodeEsewaData(encodedData: string): Record<string, unknown> | null {
  try {
    const json = Buffer.from(encodedData, 'base64').toString('utf8');
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function verifyEsewaSignature(
  payload: Record<string, unknown>,
  secretKey: string,
): boolean {
  const signedFieldNames = payload.signed_field_names;
  const receivedSignature = payload.signature;

  if (
    typeof signedFieldNames !== 'string' ||
    !signedFieldNames.trim() ||
    typeof receivedSignature !== 'string' ||
    !receivedSignature.trim()
  ) {
    return false;
  }

  const fields = signedFieldNames
    .split(',')
    .map((f) => f.trim())
    .filter(Boolean);

  if (fields.length === 0) return false;

  const message = fields
    .map((field) => `${field}=${String(payload[field] ?? '')}`)
    .join(',');

  const expectedSignature = signEsewaMessage(message, secretKey);

  const a = Buffer.from(expectedSignature, 'utf8');
  const b = Buffer.from(receivedSignature, 'utf8');
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}

export interface EsewaStatusResult {
  status?: string;
  total_amount?: number | string;
  transaction_uuid?: string;
  ref_id?: string | null;
}

export async function checkEsewaTransactionStatus(params: {
  productCode: string;
  totalAmount: number;
  transactionUuid: string;
}): Promise<EsewaStatusResult | null> {
  const { statusUrl } = getEsewaConfig();
  const url = new URL(statusUrl);
  url.searchParams.set('product_code', params.productCode);
  url.searchParams.set('total_amount', String(params.totalAmount));
  url.searchParams.set('transaction_uuid', params.transactionUuid);

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as EsewaStatusResult;
  } catch {
    return null;
  }
}

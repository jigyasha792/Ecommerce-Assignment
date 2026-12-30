import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const url = new URL('/checkout', request.url);
  url.searchParams.set('status', 'failed');
  return NextResponse.redirect(url);
}

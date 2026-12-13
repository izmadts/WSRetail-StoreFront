import { NextRequest, NextResponse } from 'next/server';

/**
 * Server-side only. WSRETAIL_API_URL and WSRETAIL_INTEGRATION_KEY are
 * plain (non-NEXT_PUBLIC_) env vars, so Next.js never bundles them into
 * client JS - this route is the one place they're read, and the shared
 * integration key never leaves the server. The browser calls THIS route;
 * this route calls WSRetail's real /connect with the key attached.
 */
export async function POST(request: NextRequest) {
  const apiBase = process.env.WSRETAIL_API_URL;
  const integrationKey = process.env.WSRETAIL_INTEGRATION_KEY;

  if (!apiBase || !integrationKey) {
    return NextResponse.json(
      { success: false, message: 'Storefront is not configured (missing WSRETAIL_API_URL/WSRETAIL_INTEGRATION_KEY).' },
      { status: 500 }
    );
  }

  const payload = await request.json().catch(() => ({}));

  // Only the profile fields a shopper may set about themselves are passed
  // through (checkout sends email/address for a first-time customer).
  const allowed = ['name', 'phone', 'email', 'address', 'address_2', 'city', 'state', 'country'] as const;
  const fields: Record<string, string> = {};
  for (const key of allowed) {
    const value = payload?.[key];
    if (typeof value === 'string' && value.trim() !== '') fields[key] = value.trim();
  }

  const upstream = await fetch(`${apiBase}/connect`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Integration-Key': integrationKey,
    },
    body: JSON.stringify({ ...fields, device_name: 'storefront-web' }),
  });

  const body = await upstream.json().catch(() => ({}));

  return NextResponse.json(body, { status: upstream.status });
}

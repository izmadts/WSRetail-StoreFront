import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { API_BASE } from './lib/config';
import { PREVIEW_COOKIE, PREVIEW_MAX_AGE, PREVIEW_OFF, isPreviewKey } from './lib/coming-soon';
import { POLICY_SLUGS } from './lib/policies';

/**
 * Coming soon mode (WSRetail Settings > Ecommerce > Coming Soon).
 * While it is on, every page is rewritten to /coming-soon, so the address bar
 * keeps the URL the visitor opened. A team member who opens ?preview=<key>
 * gets a cookie and sees the full shop; ?preview=off removes it.
 */

interface Gate {
  enabled: boolean;
  previewSha256: string;
}

const CACHE_MS = 30_000;
let cached: { gate: Gate; at: number } | null = null;

async function getGate(): Promise<Gate> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.gate;
  try {
    const res = await fetch(`${API_BASE}/appearance`, { headers: { Accept: 'application/json' }, cache: 'no-store' });
    const body = await res.json();
    const cs = body?.data?.coming_soon;
    const gate: Gate = { enabled: cs?.enabled === true, previewSha256: String(cs?.preview_key_sha256 ?? '') };
    cached = { gate, at: Date.now() };
    return gate;
  } catch {
    // Backend unreachable: keep the last answer we had; with none, don't block the store.
    return cached?.gate ?? { enabled: false, previewSha256: '' };
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const preview = searchParams.get('preview');

  // Turning preview off works whether or not coming soon is on.
  if (preview === PREVIEW_OFF) {
    const url = request.nextUrl.clone();
    url.searchParams.delete('preview');
    const res = NextResponse.redirect(url);
    res.cookies.delete(PREVIEW_COOKIE);
    return res;
  }

  const gate = await getGate();
  if (!gate.enabled) {
    return pathname === '/coming-soon' ? NextResponse.redirect(new URL('/', request.url)) : NextResponse.next();
  }

  if (preview && (await isPreviewKey(preview, gate.previewSha256))) {
    const url = request.nextUrl.clone();
    url.searchParams.delete('preview');
    const res = NextResponse.redirect(url);
    res.cookies.set(PREVIEW_COOKIE, preview, {
      httpOnly: true,
      sameSite: 'lax',
      secure: request.nextUrl.protocol === 'https:',
      maxAge: PREVIEW_MAX_AGE,
      path: '/',
    });
    return res;
  }

  if (await isPreviewKey(request.cookies.get(PREVIEW_COOKIE)?.value, gate.previewSha256)) {
    return NextResponse.next();
  }

  if (pathname === '/coming-soon') return NextResponse.next();
  // Policy pages stay open: Google Merchant Center and Meta ads review them
  // before the shop opens, and the coming soon page links to them.
  if ((POLICY_SLUGS as readonly string[]).includes(pathname.slice(1))) return NextResponse.next();

  const res = NextResponse.rewrite(new URL('/coming-soon', request.url));
  // Only the home page should be indexed while the shop is closed.
  if (pathname !== '/') res.headers.set('X-Robots-Tag', 'noindex');
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

export const config = {
  matcher: [
    // Everything except Next internals, our own API routes, and files with an extension
    // (images, fonts, robots.txt, sitemap.xml, the coming soon video).
    '/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$).*)',
  ],
};

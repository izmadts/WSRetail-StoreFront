// Shared by proxy.ts and app/coming-soon. No server-only values here.

/** Cookie holding the preview key a team member opened (?preview=<key>). */
export const PREVIEW_COOKIE = 'store_preview';

/** Opening ?preview=off removes the cookie. */
export const PREVIEW_OFF = 'off';

export const PREVIEW_MAX_AGE = 60 * 60 * 24 * 30;

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** True when `key` is the preview key whose hash the backend published. */
export async function isPreviewKey(key: string | undefined, expectedSha256: string): Promise<boolean> {
  if (!key || !expectedSha256 || key.length > 200) return false;
  return (await sha256Hex(key)) === expectedSha256.toLowerCase();
}

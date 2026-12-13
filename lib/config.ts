// Shared by server and client code. Only NEXT_PUBLIC_ values belong here -
// the integration key is read solely in app/api/connect/route.ts and
// lib/catalog.ts (server-only).

export const API_BASE =
  process.env.NEXT_PUBLIC_WSRETAIL_API_URL || 'http://localhost:8000/api/v1/customer';

// WSRetail returns image paths relative to its own public/ folder (see the
// API docs > Products): the full URL is the backend's root URL + path. The
// root is the API base minus its /api/v1/customer suffix, which also keeps
// a sub-folder install (e.g. http://localhost/wsretail/public) working.
export const BACKEND_ORIGIN = API_BASE.replace(/\/api\/v1\/customer\/?$/, '');

export function imageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path;
  return `${BACKEND_ORIGIN}/${path.replace(/^\/+/, '')}`;
}

export const STORE_NAME_FALLBACK = process.env.NEXT_PUBLIC_STORE_NAME || 'Store';

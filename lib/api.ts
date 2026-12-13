import type { Customer, Order, PaymentMethod, ShippingAddress } from './types';
import { API_BASE } from './config';

// Browser-side calls made as the signed-in customer (Bearer token from
// /connect). The catalog itself is fetched on the server - see
// lib/catalog.ts. Never put the integration key here; it stays in
// app/api/connect/route.ts because it authenticates this storefront to
// WSRetail as a whole, not one shopper.

const TOKEN_KEY = 'wsretail_customer_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  window.localStorage.removeItem(TOKEN_KEY);
}

class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;
  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const body = await res.json().catch(() => ({}));

  if (!res.ok || body.success === false) {
    // Validation failures carry per-field messages; surface the first one
    // instead of the generic "Validation failed".
    const fieldErrors = body.errors as Record<string, string[]> | undefined;
    const first = fieldErrors ? Object.values(fieldErrors)[0]?.[0] : undefined;
    throw new ApiError(first || body.message || 'Request failed.', res.status, fieldErrors);
  }

  return body.data as T;
}

export { ApiError };

export interface PlaceOrderPayload {
  sale_date: string;
  payment_method?: string;
  notes?: string;
  shipping_address?: ShippingAddress;
  items: { product_id: number; quantity: number; product_variant_id?: number }[];
  /** Lets WSRetail report this purchase to Meta server-side (same event_id as the pixel). */
  tracking?: { event_id: string; event_source_url?: string; fbp?: string; fbc?: string };
}

export const api = {
  me: () => request<Customer>('/me'),

  updateProfile: (payload: Partial<Customer>) =>
    request<Customer>('/me', { method: 'PUT', body: JSON.stringify(payload) }),

  logout: () => request<null>('/logout', { method: 'POST' }),

  paymentMethods: () => request<PaymentMethod[]>('/payment-methods'),

  orders: (status?: string) =>
    request<Order[]>(`/orders${status ? `?status=${encodeURIComponent(status)}` : ''}`),

  order: (id: number) => request<Order>(`/orders/${id}`),

  // A public retail store: every order is cash-term (paid on delivery or
  // through the chosen payment method), never on account/credit.
  placeOrder: (payload: PlaceOrderPayload) =>
    request<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify({ ...payload, payment_term: 'cash' }),
    }),

  cancelOrder: (id: number) => request<Order>(`/orders/${id}/cancel`, { method: 'POST' }),
};

/**
 * Connect (sign in) goes through OUR OWN server route, not WSRetail
 * directly - see app/api/connect/route.ts. That route holds the shared
 * integration key server-side and proxies the call, so the key never
 * reaches the browser.
 */
export interface ConnectDetails {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  address_2?: string;
  city?: string;
  state?: string;
  country?: string;
}

export async function connect(details: ConnectDetails): Promise<{ token: string; customer: Customer }> {
  const res = await fetch('/api/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(details),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.success) {
    const fieldErrors = body.errors as Record<string, string[]> | undefined;
    const first = fieldErrors ? Object.values(fieldErrors)[0]?.[0] : undefined;
    throw new ApiError(first || body.message || 'Could not connect.', res.status);
  }
  return body.data;
}

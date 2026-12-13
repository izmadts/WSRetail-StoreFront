'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { connect } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function ConnectForm({ redirectTo = '/account' }: { redirectTo?: string }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { login } = useAuth();
  const router = useRouter();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { token, customer } = await connect({ name: name.trim(), phone: phone.trim() });
      login(token, customer);
      router.push(redirectTo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in. Please try again.');
      setLoading(false);
    }
  };

  const input =
    'w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent';

  return (
    <form onSubmit={submit} className="w-full space-y-4">
      {error && (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
      <label className="block">
        <span className="mb-1 block text-sm text-gray-700">Your name <span className="text-red-600">*</span></span>
        <input
          type="text"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={input}
          placeholder="Full name"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm text-gray-700">Phone number <span className="text-red-600">*</span></span>
        <input
          type="tel"
          required
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={input}
          placeholder="03XXXXXXXXX"
        />
      </label>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-accent py-3 text-sm font-semibold uppercase tracking-wide text-white hover:brightness-110 disabled:opacity-60"
      >
        {loading ? 'Signing in…' : 'Continue'}
      </button>
      <p className="text-center text-xs text-gray-500">
        No password needed – we recognise you by your phone number.
      </p>
    </form>
  );
}

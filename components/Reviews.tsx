'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { Review, ReviewSummary } from '@/lib/types';
import Stars from './Stars';

function ReviewItem({ review }: { review: Review }) {
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <Stars rating={review.rating} size={14} />
        <span className="font-semibold text-gray-900">{review.name}</span>
        {review.city && <span className="text-gray-500">{review.city}</span>}
        {review.is_verified_buyer && (
          <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">✓ Verified buyer</span>
        )}
      </div>
      {review.body && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-700">{review.body}</p>}
      {review.admin_reply && (
        <p className="mt-2 rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-600">
          <span className="font-medium text-gray-800">Store reply: </span>
          {review.admin_reply}
        </p>
      )}
    </li>
  );
}

export function ReviewSummaryBlock({ summary }: { summary: ReviewSummary }) {
  if (!summary.count || summary.average === null) return null;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="text-center">
        <p className="text-4xl font-bold">{summary.average.toFixed(1)}</p>
        <Stars rating={summary.average} />
        <p className="mt-1 text-xs text-gray-500">
          {summary.count} review{summary.count === 1 ? '' : 's'}
        </p>
      </div>
      <ul className="min-w-48 flex-1 space-y-1 text-xs text-gray-600">
        {[5, 4, 3, 2, 1].map((r) => {
          const n = summary.breakdown?.[r] ?? 0;
          return (
            <li key={r} className="flex items-center gap-2">
              <span className="w-6">{r}★</span>
              <span className="h-2 flex-1 overflow-hidden rounded bg-gray-100">
                <span className="block h-full bg-amber-400" style={{ width: `${(n / summary.count) * 100}%` }} />
              </span>
              <span className="w-6 text-right">{n}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ReviewForm({ productId, buyersOnly, onDone }: { productId: number; buyersOnly: boolean; onDone: (msg: string) => void }) {
  const { customer } = useAuth();
  const pathname = usePathname();
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  if (!customer) {
    return (
      <p className="text-sm text-gray-600">
        <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="font-medium text-accent hover:underline">
          Sign in with your phone number
        </Link>{' '}
        to write a review{buyersOnly ? ' of a product you ordered' : ''}.
      </p>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating) {
      setError('Please choose a star rating.');
      return;
    }
    setSending(true);
    setError('');
    try {
      const res = await api.submitReview(productId, { rating, body: body.trim() || undefined });
      onDone(res.status === 'approved' ? 'Thank you for your review!' : 'Thank you! Your review will appear once the store has checked it.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your review.');
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-gray-200 p-4">
      <p className="font-semibold">Write a review</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={rating === r}
            aria-label={`${r} star${r === 1 ? '' : 's'}`}
            onClick={() => setRating(r)}
            className={`text-3xl leading-none ${r <= rating ? 'text-amber-400' : 'text-gray-300 hover:text-amber-200'}`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        rows={3}
        maxLength={2000}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="How did it work for you?"
        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={sending} className="rounded-md bg-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
        {sending ? 'Sending…' : 'Submit review'}
      </button>
    </form>
  );
}

/** Reviews of one product: summary, list (loaded from WSRetail) and the write form. */
export default function Reviews({ productId, buyersOnly }: { productId: number; buyersOnly: boolean }) {
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [thanks, setThanks] = useState('');

  const load = useCallback(
    (p: number) =>
      api
        .reviews(productId, p)
        .then((data) => {
          setSummary(data.summary);
          setReviews((prev) => (p === 1 ? data.reviews : [...prev, ...data.reviews]));
          setPage(p);
          setLastPage(data.last_page ?? 1);
        })
        .catch(() => {}),
    [productId]
  );

  useEffect(() => {
    load(1);
  }, [load]);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div>
        {summary && <ReviewSummaryBlock summary={summary} />}
        {reviews.length === 0 ? (
          <p className="text-sm text-gray-500">No reviews yet. Be the first to share your experience.</p>
        ) : (
          <ul className="mt-4 divide-y divide-gray-100">
            {reviews.map((r) => (
              <ReviewItem key={r.id} review={r} />
            ))}
          </ul>
        )}
        {page < lastPage && (
          <button type="button" onClick={() => load(page + 1)} className="mt-2 text-sm font-medium text-accent hover:underline">
            Show more reviews
          </button>
        )}
      </div>
      <div>
        {thanks ? (
          <p className="rounded-lg bg-green-50 p-4 text-sm text-green-800">{thanks}</p>
        ) : (
          <ReviewForm productId={productId} buyersOnly={buyersOnly} onDone={setThanks} />
        )}
      </div>
    </div>
  );
}

/** A fixed list of reviews (landing pages), no loading or form. */
export function ReviewList({ reviews }: { reviews: Review[] }) {
  return (
    <ul className="divide-y divide-gray-100">
      {reviews.map((r) => (
        <ReviewItem key={r.id} review={r} />
      ))}
    </ul>
  );
}

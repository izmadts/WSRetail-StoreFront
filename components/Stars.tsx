/** Read-only star rating, e.g. 4.5 shows four and a half filled stars. */
export default function Stars({ rating, size = 16, className = '' }: { rating: number; size?: number; className?: string }) {
  const pct = Math.max(0, Math.min(5, rating)) * 20;
  return (
    <span
      role="img"
      aria-label={`${rating.toFixed(1)} out of 5 stars`}
      className={`relative inline-block leading-none ${className}`}
      style={{ fontSize: size }}
    >
      <span className="text-gray-300" aria-hidden>
        ★★★★★
      </span>
      <span className="absolute inset-0 overflow-hidden whitespace-nowrap text-amber-400" style={{ width: `${pct}%` }} aria-hidden>
        ★★★★★
      </span>
    </span>
  );
}

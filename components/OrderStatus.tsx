const STYLES: Record<string, string> = {
  draft: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  partial: 'bg-indigo-100 text-indigo-800',
  paid: 'bg-green-100 text-green-800',
  completed: 'bg-green-100 text-green-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-700',
};

export default function OrderStatus({ status, label }: { status: string; label: string }) {
  // "draft" is WSRetail's word for an order awaiting the store's review.
  const text = status === 'draft' ? 'Pending confirmation' : label || status;
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLES[status] ?? 'bg-gray-100 text-gray-700'}`}>
      {text}
    </span>
  );
}

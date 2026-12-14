import type { Faq } from '@/lib/types';

export default function Faqs({ faqs }: { faqs: Faq[] }) {
  if (faqs.length === 0) return null;
  return (
    <div className="divide-y divide-gray-200 rounded-lg border border-gray-200">
      {faqs.map((f, i) => (
        <details key={i} className="group px-4 py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-gray-900">
            {f.q}
            <span className="text-xl leading-none text-gray-400 transition group-open:rotate-45" aria-hidden>
              +
            </span>
          </summary>
          <p className="mt-2 whitespace-pre-line text-sm leading-7 text-gray-700">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

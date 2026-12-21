import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPolicy } from '@/lib/catalog';
import { parsePolicy } from '@/lib/policies';
import { Container } from './ui';

/** Shared by app/return-policy, app/shipping-policy, app/privacy-policy and app/terms. */
export async function policyMetadata(slug: string): Promise<Metadata> {
  const policy = await getPolicy(slug);
  if (!policy) return { title: 'Page not found', robots: { index: false } };
  return {
    title: policy.title,
    description: policy.content.replace(/^#+\s+/gm, '').replace(/\s+/g, ' ').slice(0, 160),
    alternates: { canonical: `/${slug}` },
  };
}

export default async function PolicyPage({ slug }: { slug: string }) {
  const policy = await getPolicy(slug);
  if (!policy) notFound();

  return (
    <Container className="py-10 lg:py-14">
      <article className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold text-gray-900">{policy.title}</h1>
      {policy.updated_at && <p className="mt-2 text-sm text-gray-500">Last updated: {policy.updated_at}</p>}
      <div dir="auto" className="mt-8 space-y-4 text-base leading-7 text-gray-700">
        {parsePolicy(policy.content).map((block, i) => {
          if (block.type === 'heading') {
            return (
              <h2 key={i} className="pt-4 text-xl font-semibold text-gray-900">
                {block.text}
              </h2>
            );
          }
          if (block.type === 'list') {
            return (
              <ul key={i} className="list-disc space-y-1.5 ps-6">
                {block.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ul>
            );
          }
          return (
            <p key={i} className="whitespace-pre-line">
              {block.text}
            </p>
          );
        })}
      </div>
      </article>
    </Container>
  );
}

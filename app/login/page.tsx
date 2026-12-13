import type { Metadata } from 'next';
import ConnectForm from '@/components/ConnectForm';
import { safeNext } from '@/lib/format';
import { Container, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { next } = await searchParams;
  const redirectTo = safeNext(Array.isArray(next) ? next[0] : next);

  return (
    <>
      <PageHeader title="My account" crumbs={[{ label: 'Sign in' }]} />
      <Container className="flex justify-center py-12">
        <div className="w-full max-w-md rounded-lg border border-gray-200 p-8">
          <h2 className="mb-1 text-xl font-bold">Sign in</h2>
          <p className="mb-6 text-sm text-gray-500">Enter your name and phone number to see your orders.</p>
          <ConnectForm redirectTo={redirectTo} />
        </div>
      </Container>
    </>
  );
}

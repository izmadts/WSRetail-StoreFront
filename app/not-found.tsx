import Link from 'next/link';
import { Container } from '@/components/ui';
import { SearchIcon } from '@/components/icons';

export default function NotFound() {
  return (
    <Container className="flex flex-col items-center py-24 text-center">
      <p className="text-7xl font-black text-accent">404</p>
      <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
      <p className="mt-2 max-w-md text-gray-500">
        The page you are looking for may have moved or no longer exists. Try searching the shop instead.
      </p>
      <form action="/shop" method="get" role="search" className="mt-8 flex w-full max-w-md overflow-hidden rounded-md border-2 border-accent">
        <input
          type="search"
          name="q"
          placeholder="Search for products..."
          aria-label="Search products"
          className="min-w-0 flex-1 px-4 py-2.5 text-sm focus:outline-none"
        />
        <button type="submit" className="bg-accent px-5 text-white" aria-label="Search">
          <SearchIcon />
        </button>
      </form>
      <Link href="/" className="mt-6 text-sm font-medium text-gray-700 hover:text-accent">
        ← Back to home
      </Link>
    </Container>
  );
}

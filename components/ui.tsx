import Link from 'next/link';
import { ChevronRightIcon } from './icons';

export function Container({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-7xl px-4 ${className}`}>{children}</div>;
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-gray-500">
      <ol className="flex flex-wrap items-center gap-1">
        <li>
          <Link href="/" className="hover:text-accent">
            Home
          </Link>
        </li>
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1">
            <ChevronRightIcon width={14} height={14} />
            {item.href ? (
              <Link href={item.href} className="hover:text-accent">
                {item.label}
              </Link>
            ) : (
              <span className="text-gray-800" aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({
  title,
  crumbs,
}: {
  title: string;
  crumbs: { label: string; href?: string }[];
}) {
  return (
    <div className="border-b border-gray-200 bg-gray-50">
      <Container className="py-8 text-center">
        <h1 className="mb-2 text-3xl font-bold tracking-tight">{title}</h1>
        <div className="flex justify-center">
          <Breadcrumbs items={crumbs} />
        </div>
      </Container>
    </div>
  );
}

export function SectionHeading({
  title,
  href,
  linkLabel = 'View all',
}: {
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 border-b border-gray-200">
      <h2 className="-mb-px border-b-2 border-accent pb-3 text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
      {href && (
        <Link href={href} className="pb-3 text-sm font-medium text-gray-600 hover:text-accent">
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="rounded-lg border border-dashed border-gray-300 px-6 py-16 text-center">
      <p className="text-lg font-semibold text-gray-800">{title}</p>
      {text && <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">{text}</p>}
      {action && (
        <Link
          href={action.href}
          className="mt-6 inline-block rounded-md bg-accent px-6 py-2.5 text-sm font-medium text-white hover:brightness-110"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function StoreUnavailable() {
  return (
    <EmptyState
      title="The store is temporarily unavailable"
      text="We couldn't load the product catalog right now. Please try again in a few minutes."
    />
  );
}

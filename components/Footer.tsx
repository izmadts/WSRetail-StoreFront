import Link from 'next/link';
import type { Appearance, CategoryWithSlug } from '@/lib/types';
import { navLinksFor } from './Header';
import Logo from './Logo';

export default function Footer({
  appearance,
  categories,
}: {
  appearance: Appearance;
  categories: CategoryWithSlug[];
}) {
  const links = navLinksFor(appearance);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 bg-footer text-footer-fg">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Link href="/" aria-label={`${appearance.brand_name} home`}>
            <Logo appearance={appearance} />
          </Link>
          {appearance.footer_text && (
            <p className="whitespace-pre-line text-sm leading-6 opacity-75">{appearance.footer_text}</p>
          )}
        </div>

        <FooterColumn title="Useful links">
          {links.map((l) => (
            <FooterLink key={`${l.label}-${l.url}`} href={l.url}>
              {l.label}
            </FooterLink>
          ))}
          <FooterLink href="/shop">All products</FooterLink>
        </FooterColumn>

        {categories.length > 0 && (
          <FooterColumn title="Categories">
            {categories.slice(0, 8).map((c) => (
              <FooterLink key={c.id} href={`/product-category/${c.slug}`}>
                {c.name}
              </FooterLink>
            ))}
          </FooterColumn>
        )}

        <FooterColumn title="Let us help you">
          <FooterLink href="/account">My account</FooterLink>
          <FooterLink href="/orders">Track my orders</FooterLink>
          <FooterLink href="/wishlist">Wishlist</FooterLink>
          <FooterLink href="/cart">Shopping cart</FooterLink>
          <FooterLink href="/checkout">Checkout</FooterLink>
          {appearance.policies.map((p) => (
            <FooterLink key={p.slug} href={`/${p.slug}`}>
              {p.title}
            </FooterLink>
          ))}
        </FooterColumn>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-center text-xs opacity-60">
          © {year} {appearance.brand_name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider">{title}</h2>
      <ul className="space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="text-sm opacity-75 transition hover:text-accent hover:opacity-100">
        {children}
      </Link>
    </li>
  );
}

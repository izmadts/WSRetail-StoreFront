import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { Roboto } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import { CartProvider } from '@/lib/cart-context';
import { WishlistProvider } from '@/lib/wishlist-context';
import { getAppearance, getCategories } from '@/lib/catalog';
import { themeVars } from '@/lib/colors';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import Analytics from '@/components/Analytics';
import WhatsAppButton from '@/components/WhatsAppButton';

const roboto = Roboto({
  variable: '--font-roboto',
  subsets: ['latin'],
  weight: ['400', '500', '700', '900'],
});

export async function generateMetadata(): Promise<Metadata> {
  const appearance = await getAppearance();
  return {
    title: { default: appearance.brand_name, template: `%s | ${appearance.brand_name}` },
    description: appearance.hero.subtitle || `Shop online at ${appearance.brand_name}`,
  };
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const [appearance, categories] = await Promise.all([getAppearance(), getCategories()]);

  return (
    <html lang="en" className={`${roboto.variable} h-full antialiased`}>
      <body
        className="flex min-h-full flex-col bg-white font-sans text-gray-900"
        style={themeVars(appearance) as CSSProperties}
      >
        <AuthProvider>
          <WishlistProvider>
            <CartProvider>
              <Header appearance={appearance} categories={categories} />
              <main className="flex-1">{children}</main>
              <Footer appearance={appearance} categories={categories} />
              <CartDrawer />
              <WhatsAppButton number={appearance.marketing.whatsapp_number} message={appearance.marketing.whatsapp_message} />
              <Analytics settings={appearance.marketing} />
            </CartProvider>
          </WishlistProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

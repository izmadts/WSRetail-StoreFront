import type { Appearance } from '@/lib/types';

export default function Logo({ appearance, light = false }: { appearance: Appearance; light?: boolean }) {
  if (appearance.logo_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={appearance.logo_url} alt={appearance.brand_name} className="h-9 w-auto max-w-44 object-contain lg:h-11" />;
  }
  return (
    <span className={`text-xl font-extrabold tracking-tight lg:text-2xl ${light ? 'text-white' : ''}`}>
      {appearance.brand_name}
    </span>
  );
}

import type { Appearance } from './types';

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function safeHex(value: string | undefined, fallback: string): string {
  return value && HEX.test(value.trim()) ? value.trim() : fallback;
}

/** Dark text on light backgrounds, white on dark (WCAG relative luminance). */
function readableOn(hex: string): string {
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.4 ? '#111827' : '#ffffff';
}

/**
 * CSS custom properties for the colors an admin sets in WSRetail
 * (Settings > Ecommerce > Appearance). globals.css maps them to Tailwind
 * colors (bg-accent, bg-header, text-header-fg, ...). Values are validated
 * as hex because they are injected into a style attribute.
 */
export function themeVars(appearance: Appearance): Record<string, string> {
  const c = appearance.section_colors;
  const header = safeHex(c.header_bg, '#ffffff');
  const footer = safeHex(c.footer_bg, '#111827');
  const hero = safeHex(c.hero_bg, '#111827');
  return {
    '--accent': safeHex(c.accent, '#16a34a'),
    '--header-bg': header,
    '--header-fg': readableOn(header),
    '--footer-bg': footer,
    '--footer-fg': readableOn(footer),
    '--hero-bg': hero,
    '--hero-fg': safeHex(c.hero_text, readableOn(hero)),
  };
}

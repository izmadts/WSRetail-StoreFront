// wa.me links for the WhatsApp chat and "Order on WhatsApp" buttons. The
// number comes from WSRetail (Settings > Ecommerce > Marketing) as digits
// with the country code, e.g. 923001234567.

export function whatsappLink(number: string, text?: string): string | null {
  const digits = (number || '').replace(/\D+/g, '');
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

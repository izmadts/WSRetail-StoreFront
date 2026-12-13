'use client';

import { trackContact } from '@/lib/track';
import { whatsappLink } from '@/lib/whatsapp';
import { WhatsAppIcon } from './icons';

/** Floating chat button, bottom-right on every page, when a number is set. */
export default function WhatsAppButton({ number, message }: { number: string; message?: string }) {
  const href = whatsappLink(number, message || undefined);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackContact('chat')}
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/40"
    >
      <WhatsAppIcon width={30} height={30} />
    </a>
  );
}

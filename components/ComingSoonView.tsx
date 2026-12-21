'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { trackLead } from '@/lib/track';
import { whatsappLink } from '@/lib/whatsapp';
import type { ComingSoonSettings } from '@/lib/types';

interface Props {
  brandName: string;
  logoUrl: string | null;
  settings: ComingSoonSettings;
  whatsappNumber: string;
  footerText: string;
  /** Policy pages, linked under the footer text. */
  policies?: { slug: string; title: string }[];
}

function remaining(target: number, now: number) {
  const s = Math.max(0, Math.floor((target - now) / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

function Countdown({ launchAt }: { launchAt: string }) {
  const target = Date.parse(launchAt);
  // Rendered on the client only: the server's clock would not match the visitor's.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  if (now === null || Number.isNaN(target) || target <= now) return null;
  const r = remaining(target, now);
  const cells: [number, string][] = [[r.days, 'Days'], [r.hours, 'Hours'], [r.minutes, 'Minutes'], [r.seconds, 'Seconds']];
  return (
    <div className="mt-8 flex justify-center gap-3 sm:gap-4" aria-label="Time until we open">
      {cells.map(([value, label]) => (
        <div key={label} className="w-16 rounded-xl border border-white/25 bg-white/10 py-3 backdrop-blur-sm sm:w-20">
          <div className="text-2xl font-bold tabular-nums sm:text-3xl">{String(value).padStart(2, '0')}</div>
          <div className="mt-1 text-[10px] uppercase tracking-widest text-white/70 sm:text-xs">{label}</div>
        </div>
      ))}
    </div>
  );
}

function SignupForm() {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setState('sending');
    try {
      await api.launchSignup({ phone, name: name || undefined });
      trackLead();
      setState('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
      setState('idle');
    }
  }

  if (state === 'done') {
    return <p className="mt-8 rounded-xl bg-white/15 px-5 py-4 text-sm backdrop-blur-sm">Thank you! We will message you on WhatsApp when we open.</p>;
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-8 w-full max-w-md space-y-3 text-left">
      <p className="text-center text-sm text-white/80">Be the first to know when we open.</p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={100} autoComplete="name"
          className="w-full rounded-lg border border-white/30 bg-white/90 px-4 py-3 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-accent sm:w-2/5"
        />
        <input
          type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp number" required maxLength={30} autoComplete="tel" inputMode="tel"
          className="w-full rounded-lg border border-white/30 bg-white/90 px-4 py-3 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>
      <button type="submit" disabled={state === 'sending'}
        className="w-full rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:opacity-90 disabled:opacity-60">
        {state === 'sending' ? 'Sending...' : 'Notify me'}
      </button>
      {error && <p className="text-center text-sm text-red-200" role="alert">{error}</p>}
    </form>
  );
}

export default function ComingSoonView({ brandName, logoUrl, settings, whatsappNumber, footerText, policies = [] }: Props) {
  const wa = whatsappLink(whatsappNumber, `Assalam o Alaikum ${brandName}!`);
  const mobileVideo = settings.video_mobile_url || settings.video_desktop_url;

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-hero text-white">
      {settings.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={settings.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {settings.video_desktop_url && (
        <video className="absolute inset-0 hidden h-full w-full object-cover md:block" src={settings.video_desktop_url}
          poster={settings.image_url ?? undefined} autoPlay muted loop playsInline preload="metadata" />
      )}
      {mobileVideo && (
        <video className="absolute inset-0 h-full w-full object-cover md:hidden" src={mobileVideo}
          poster={settings.image_url ?? undefined} autoPlay muted loop playsInline preload="metadata" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/70" />

      <div className="relative flex min-h-full flex-col items-center justify-center px-6 py-16 text-center">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt={brandName} className="mb-8 h-16 w-auto drop-shadow-lg sm:h-20" />
        ) : (
          <p className="mb-8 text-2xl font-bold tracking-wide">{brandName}</p>
        )}
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/75">Coming soon</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-tight drop-shadow sm:text-5xl lg:text-6xl">{settings.title}</h1>
        {settings.message && <p className="mt-5 max-w-xl text-base text-white/85 sm:text-lg">{settings.message}</p>}
        {settings.secondary_text && <p dir="auto" className="mt-3 max-w-xl text-lg text-white/90 sm:text-xl">{settings.secondary_text}</p>}
        {settings.launch_at && <Countdown launchAt={settings.launch_at} />}
        {settings.signups_enabled && <SignupForm />}
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/40 px-5 py-2 text-sm font-medium hover:bg-white/10">
            Questions? Chat on WhatsApp
          </a>
        )}
        <p className="mt-12 text-xs text-white/60">{footerText || `© ${new Date().getFullYear()} ${brandName}`}</p>
        {policies.length > 0 && (
          <nav aria-label="Policies" className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-white/60">
            {policies.map((p) => (
              <a key={p.slug} href={`/${p.slug}`} className="underline-offset-2 hover:text-white hover:underline">
                {p.title}
              </a>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}

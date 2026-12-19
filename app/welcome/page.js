'use client';
import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { setPartnerSlug } from '@/lib/util';
import { Icon, LogoMark } from '@/components/ui';

function Welcome() {
  const params = useSearchParams();
  const slug = params.get('p');

  useEffect(() => {
    if (!slug) return;
    setPartnerSlug(slug);
    supabase.rpc('log_scan', { p_slug: slug });
  }, [slug]);

  const perks = [
    ['bolt', '#FBE9DF', '#C2410C', 'Flash deals, right now', 'Attractions post deals when they have open spots.'],
    ['pin', '#E7EFE9', '#1E4D35', 'Sorted by what’s close', 'Pigeon Forge, Gatlinburg and Sevierville.'],
    ['check', '#ECEBE5', '#3F4943', 'Free. Nothing to download.', 'Claim a deal and show your phone at the counter.'],
  ];

  return (
    <div className="phone">
      <div style={{ position: 'relative', background: 'var(--green)', color: '#fff', padding: '28px 24px 64px', overflow: 'hidden' }}>
        <svg width="100%" height="140" viewBox="0 0 390 140" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, bottom: 0 }} aria-hidden="true">
          <path d="M0 140 L60 70 L110 105 L180 30 L250 100 L310 55 L390 120 L390 140 Z" fill="rgba(255,255,255,.10)" />
        </svg>
        <div className="logo" style={{ position: 'relative' }}><LogoMark size={36} />Holler</div>
        <h1 style={{ position: 'relative', marginTop: 36, fontSize: 40, lineHeight: 1.05 }}>Welcome to the Smokies.</h1>
        <p style={{ position: 'relative', margin: '12px 0 0', fontSize: 16, lineHeight: 1.45, color: '#E6EFE9' }}>
          Today’s best local deals, live and in one place. You’ll never need a coupon book again.
        </p>
      </div>
      <main className="v-body" style={{ marginTop: -28, paddingBottom: 32 }}>
        <div className="box" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 18, borderRadius: 20 }}>
          {perks.map(([icon, bg, fg, title, text]) => (
            <div key={title} style={{ display: 'flex', gap: 14 }}>
              <span style={{ flex: 'none', width: 40, height: 40, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={fg} /></span>
              <div><div style={{ fontWeight: 700, fontSize: 15 }}>{title}</div><div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>{text}</div></div>
            </div>
          ))}
        </div>
        <Link href="/" className="btn btn-orange" style={{ marginTop: 12 }}>Show deals near me <Icon name="arrow" color="#fff" /></Link>
      </main>
    </div>
  );
}

export default function WelcomePage() {
  return <Suspense><Welcome /></Suspense>;
}

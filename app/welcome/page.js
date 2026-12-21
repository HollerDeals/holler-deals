'use client';
import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { setPartnerSlug } from '@/lib/util';
import { Icon, LogoMark } from '@/components/ui';
import { SkyScene } from '@/components/scene';
import { Mascot } from '@/components/mascot';

function Welcome() {
  const params = useSearchParams();
  const slug = params.get('p');

  useEffect(() => {
    if (!slug) return;
    setPartnerSlug(slug);
    supabase.rpc('log_scan', { p_slug: slug });
  }, [slug]);

  const perks = [
    ['bolt', '#FDE6EE', '#D81F5C', 'Flash deals, right now', 'Attractions post deals when they have open spots.'],
    ['pin', '#EFE7FD', '#6D28D9', 'Sorted by what’s close', 'Pigeon Forge, Gatlinburg and Sevierville.'],
    ['check', '#ECEBE5', '#3F4943', 'Free. Nothing to download.', 'Claim a deal and show your phone at the counter.'],
  ];

  return (
    <div className="phone">
      <div className="welcome-hero">
        <SkyScene height={170} />
        <div className="welcome-bear"><Mascot pose="wave" size={124} eager /></div>
        <div className="logo" style={{ position: 'relative' }}><LogoMark size={36} />Holler</div>
        <h1 style={{ marginTop: 40, fontSize: 42, lineHeight: 1.02, letterSpacing: '-1px', fontWeight: 800 }}>Welcome to the Smokies.</h1>
        <p style={{ margin: '14px 0 0', fontSize: 16, lineHeight: 1.45, color: '#E6EFE9' }}>
          Today’s best local deals, live and in one place. You’ll never need a coupon book again.
        </p>
      </div>
      <main className="v-body" style={{ marginTop: -48, paddingBottom: 32, position: 'relative' }}>
        <div className="box" style={{ display: 'flex', flexDirection: 'column', gap: 18, padding: 20, borderRadius: 24, boxShadow: 'var(--shadow-md)' }}>
          {perks.map(([icon, bg, fg, title, text]) => (
            <div key={title} style={{ display: 'flex', gap: 14 }}>
              <span style={{ flex: 'none', width: 40, height: 40, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={fg} /></span>
              <div><div style={{ fontWeight: 700, fontSize: 15 }}>{title}</div><div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>{text}</div></div>
            </div>
          ))}
        </div>
        <Link href="/" className="btn btn-hot" style={{ marginTop: 12 }}>Show deals near me <Icon name="arrow" color="#fff" /></Link>
      </main>
    </div>
  );
}

export default function WelcomePage() {
  return <Suspense><Welcome /></Suspense>;
}

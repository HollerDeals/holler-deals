'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import QRCode from 'qrcode';
import { supabase } from '@/lib/supabase';
import { money, visitorToken, formatTime } from '@/lib/util';
import { Icon, LogoMark, showWas } from '@/components/ui';
import { SkyScene } from '@/components/scene';
import { Mascot } from '@/components/mascot';
import { CouponExtras } from '@/components/coupon-extras';
import { VisitFeedback } from '@/components/visit-feedback';
import { PassItOn } from '@/components/pass-it-on';

const CONFETTI = ['#FF7A3D', '#E0245E', '#FFD166', '#8B5CF6', '#14B8A6', '#FFFFFF'];

// A one-time burst of confetti the moment a visitor claims a deal.
function Confetti() {
  const [pieces] = useState(() => Array.from({ length: 70 }, (_, n) => ({
    left: Math.random() * 100, delay: Math.random() * 0.5, dur: 2.2 + Math.random() * 1.6,
    drift: (Math.random() - 0.5) * 160, spin: (Math.random() - 0.5) * 1080, w: 6 + Math.random() * 6,
    color: CONFETTI[n % CONFETTI.length], round: Math.random() > 0.7,
  })));
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, n) => (
        <i key={n} style={{ left: `${p.left}%`, width: p.w, height: p.round ? p.w : p.w * 0.45, borderRadius: p.round ? '50%' : 2, background: p.color,
          animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`, '--dx': `${p.drift}px`, '--rot': `${p.spin}deg` }} />
      ))}
    </div>
  );
}

// A ticking clock and a moving color band show staff this is a live screen, not a screenshot.
function LiveStrip() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="live-strip" aria-label="Live coupon">
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span className="mark"><LogoMark size={18} /></span>LIVE COUPON</span>
      <span className="clock">{now ? now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' }) : ''}</span>
    </div>
  );
}

export default function CouponPage() {
  const { code } = useParams();
  const [claim, setClaim] = useState(undefined);
  const [qr, setQr] = useState('');
  const [party, setParty] = useState(false); // confetti, only for the first few seconds
  const [fresh, setFresh] = useState(false); // just claimed: the cheering bear stays for this visit

  useEffect(() => {
    supabase.rpc('my_claims', { p_visitor_token: visitorToken() }).then(({ data }) => {
      setClaim((data || []).find((c) => c.code === code) || null);
    });
    if (new URLSearchParams(window.location.search).get('new') === '1') {
      setParty(true);
      setFresh(true);
      window.history.replaceState(null, '', window.location.pathname);
      setTimeout(() => setParty(false), 4500);
    }
    QRCode.toDataURL(String(code), { margin: 0, width: 360, color: { dark: '#15231B', light: '#ffffff' } }).then(setQr);
  }, [code]);

  // Show the coupon only once the code and its QR are both ready, so nothing pops in or shifts afterwards.
  if (claim === undefined || (claim && !qr)) {
    return (
      <div className="phone">
        <div className="ticket-page">
          <SkyScene height={150} />
          <div style={{ textAlign: 'center', marginTop: 120 }}>
            <div style={{ fontSize: 15, color: 'rgba(255,255,255,.85)' }}>Getting your coupon…</div>
          </div>
        </div>
      </div>
    );
  }
  if (claim === null) {
    return <div className="phone"><div className="empty"><b>Coupon not found on this phone</b><Link href="/saved">See your saved deals</Link></div></div>;
  }
  const redeemed = !!claim.redeemed_at;

  return (
    <div className="phone">
      {party && !redeemed ? <Confetti /> : null}
      <div className="ticket-page">
        <SkyScene height={150} />
        <div style={{ alignSelf: 'stretch', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link href="/" aria-label="Back to deals" style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(255,255,255,.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="back" color="#fff" width={2.2} />
          </Link>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,.78)' }}>Holler coupon</span>
          <span style={{ width: 44 }} />
        </div>
        <div style={{ textAlign: 'center' }}>
          {!redeemed ? <Mascot pose={fresh ? 'cheer' : 'wave'} size={120} eager className={fresh ? 'mascot-jump' : ''} style={{ display: 'block', margin: '0 auto 4px' }} /> : null}
          <h1 style={{ fontSize: 30, letterSpacing: '-.5px' }}>{redeemed ? 'Coupon used' : 'You’re all set!'}</h1>
          <div style={{ fontSize: 14, color: 'rgba(255,255,255,.78)', marginTop: 6 }}>{redeemed ? 'Thanks for using Holler' : 'Show this screen at the counter'}</div>
        </div>
        <div className={`ticket ${fresh ? 'ticket-pop' : ''}`} style={{ opacity: redeemed ? 0.75 : 1 }}>
          {redeemed ? <div className="used-strip">USED {formatTime(claim.redeemed_at).toUpperCase()}</div> : <LiveStrip />}
          <div className="ticket-top">
            <div style={{ textAlign: 'center' }}>
              <div className="biz" style={{ fontSize: 13 }}>{claim.business_name}</div>
              <div style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 21, marginTop: 3, letterSpacing: '-.3px' }}>{claim.title}</div>
            </div>
            <div className="qr-frame" style={{ filter: redeemed ? 'grayscale(1)' : 'none' }}>
              <img src={qr} alt={`QR code for coupon ${claim.code}`} width={168} height={168} style={{ display: 'block' }} />
            </div>
            <div className="code" style={{ textDecoration: redeemed ? 'line-through' : 'none' }}>{claim.code}</div>
          </div>
                    <div className="ticket-bottom">
            {claim.deal_price_cents !== null ? (
              <div className="row"><span style={{ color: 'var(--muted)' }}>Deal price</span><b>{money(claim.deal_price_cents)} {showWas(claim) ? <s style={{ color: 'var(--muted)', fontWeight: 400 }}>{money(claim.regular_price_cents)}</s> : null}</b></div>
            ) : null}
            <div className="row"><span style={{ color: 'var(--muted)' }}>{redeemed ? 'Used' : 'Expires'}</span><b style={{ color: redeemed ? 'var(--ink)' : 'var(--orange-text)' }}>{formatTime(redeemed ? claim.redeemed_at : claim.ends_at)}</b></div>
          </div>
        </div>
        {redeemed ? <VisitFeedback code={claim.code} businessName={claim.business_name} /> : null}
        {redeemed ? <PassItOn /> : null}
        <CouponExtras claim={claim} />
        <Link href="/saved" className="btn btn-hot" style={{ width: "100%" }}>See all saved deals</Link>
      </div>
    </div>
  );
}

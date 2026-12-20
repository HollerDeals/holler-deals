'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import QRCode from 'qrcode';
import { supabase } from '@/lib/supabase';
import { money, visitorToken, formatTime } from '@/lib/util';
import { Icon, LogoMark, showWas } from '@/components/ui';
import { Bear, SkyScene } from '@/components/scene';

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

  useEffect(() => {
    supabase.rpc('my_claims', { p_visitor_token: visitorToken() }).then(({ data }) => {
      setClaim((data || []).find((c) => c.code === code) || null);
    });
    QRCode.toDataURL(String(code), { margin: 0, width: 360, color: { dark: '#15231B', light: '#ffffff' } }).then(setQr);
  }, [code]);

  if (claim === undefined) return <div className="phone"><div className="empty">Loading your coupon…</div></div>;
  if (claim === null) {
    return <div className="phone"><div className="empty"><b>Coupon not found on this phone</b><Link href="/saved">See your saved deals</Link></div></div>;
  }
  const redeemed = !!claim.redeemed_at;

  return (
    <div className="phone">
      <div className="ticket-page">
        <SkyScene height={150} />
        <div style={{ alignSelf: 'stretch', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link href="/" aria-label="Back to deals" style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(255,255,255,.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="back" color="#fff" width={2.2} />
          </Link>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#D7E6DC' }}>Holler coupon</span>
          <span style={{ width: 44 }} />
        </div>
        <div style={{ textAlign: 'center' }}>
          {!redeemed ? <Bear size={84} wave style={{ display: 'block', margin: '0 auto 6px' }} /> : null}
          <h1 style={{ fontSize: 30, letterSpacing: '-.5px' }}>{redeemed ? 'Coupon used' : 'You’re all set!'}</h1>
          <div style={{ fontSize: 14, color: '#D7E6DC', marginTop: 6 }}>{redeemed ? 'Thanks for using Holler' : 'Show this screen at the counter'}</div>
        </div>
        <div className="ticket" style={{ opacity: redeemed ? 0.75 : 1 }}>
          {redeemed ? <div className="used-strip">USED {formatTime(claim.redeemed_at).toUpperCase()}</div> : <LiveStrip />}
          <div className="ticket-top">
            <div style={{ textAlign: 'center' }}>
              <div className="biz" style={{ fontSize: 13 }}>{claim.business_name}</div>
              <div style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 21, marginTop: 3, letterSpacing: '-.3px' }}>{claim.title}</div>
            </div>
            <div className="qr-frame" style={{ filter: redeemed ? 'grayscale(1)' : 'none' }}>
              {qr ? <img src={qr} alt={`QR code for coupon ${claim.code}`} width={168} height={168} style={{ display: 'block' }} /> : <div style={{ width: 168, height: 168 }} />}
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
        <Link href="/saved" className="btn btn-orange" style={{ width: '100%' }}>See all saved deals</Link>
      </div>
    </div>
  );
}

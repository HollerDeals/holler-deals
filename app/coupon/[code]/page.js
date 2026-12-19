'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import QRCode from 'qrcode';
import { supabase } from '@/lib/supabase';
import { money, visitorToken, formatTime } from '@/lib/util';
import { Icon } from '@/components/ui';

export default function CouponPage() {
  const { code } = useParams();
  const [claim, setClaim] = useState(undefined);
  const [qr, setQr] = useState('');

  useEffect(() => {
    supabase.rpc('my_claims', { p_visitor_token: visitorToken() }).then(({ data }) => {
      setClaim((data || []).find((c) => c.code === code) || null);
    });
    QRCode.toDataURL(String(code), { margin: 1, width: 360, color: { dark: '#15231B', light: '#ffffff' } }).then(setQr);
  }, [code]);

  if (claim === undefined) return <div className="phone"><div className="empty">Loading your coupon…</div></div>;
  if (claim === null) {
    return <div className="phone"><div className="empty"><b>Coupon not found on this phone</b><Link href="/saved">See your saved deals</Link></div></div>;
  }
  const redeemed = !!claim.redeemed_at;

  return (
    <div className="phone">
      <div className="ticket-page">
        <div style={{ alignSelf: 'stretch' }}>
          <Link href="/" aria-label="Back to deals" style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(255,255,255,.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="back" color="#fff" width={2.2} />
          </Link>
        </div>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: 30 }}>{redeemed ? 'Coupon used' : 'You’re all set!'}</h1>
          <div style={{ fontSize: 14, color: '#D7E6DC', marginTop: 6 }}>{redeemed ? 'Thanks for using Holler' : 'Show this screen at the counter'}</div>
        </div>
        <div className="ticket" style={{ opacity: redeemed ? 0.6 : 1 }}>
          <div style={{ textAlign: 'center' }}>
            <div className="biz" style={{ fontSize: 13 }}>{claim.business_name}</div>
            <div style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 20, marginTop: 2 }}>{claim.title}</div>
          </div>
          {qr ? <img src={qr} alt={`QR code for coupon ${claim.code}`} width={180} height={180} /> : <div style={{ width: 180, height: 180 }} />}
          <div className="code">{claim.code}</div>
          <div style={{ width: '100%', borderTop: '2px dashed var(--line)' }} />
          {claim.deal_price_cents !== null ? (
            <div className="row"><span style={{ color: 'var(--muted)' }}>Deal price</span><b>{money(claim.deal_price_cents)} {claim.regular_price_cents ? <s style={{ color: 'var(--muted)', fontWeight: 400 }}>{money(claim.regular_price_cents)}</s> : null}</b></div>
          ) : null}
          <div className="row"><span style={{ color: 'var(--muted)' }}>{redeemed ? 'Used' : 'Expires'}</span><b style={{ color: redeemed ? 'var(--ink)' : 'var(--orange-text)' }}>{formatTime(redeemed ? claim.redeemed_at : claim.ends_at)}</b></div>
        </div>
        <Link href="/saved" className="btn btn-orange" style={{ width: '100%' }}>See all saved deals</Link>
      </div>
    </div>
  );
}

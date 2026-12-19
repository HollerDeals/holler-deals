'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { money, timeLeft, visitorToken, partnerSlug, CATEGORY_COLORS } from '@/lib/util';
import { Icon } from '@/components/ui';

export default function DealPage() {
  const { id } = useParams();
  const router = useRouter();
  const [deal, setDeal] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase
      .from('deals')
      .select('*, businesses(name,category,address)')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => setDeal(data || null));
  }, [id]);

  async function claim() {
    setBusy(true);
    setError('');
    const { data, error } = await supabase.rpc('claim_deal', {
      p_deal_id: id,
      p_visitor_token: visitorToken(),
      p_partner_slug: partnerSlug(),
    });
    setBusy(false);
    if (error) { setError(error.message || 'Could not claim this deal.'); return; }
    router.push(`/coupon/${data[0].code}`);
  }

  if (deal === undefined) return <div className="phone"><div className="empty">Loading…</div></div>;
  if (deal === null) {
    return (
      <div className="phone"><div className="empty"><b>This deal has ended</b><a href="/">See today’s deals</a></div></div>
    );
  }
  const color = CATEGORY_COLORS[deal.businesses?.category] || '#C2410C';

  return (
    <div className="phone">
      <div className="hero" style={{ background: color }}>
        <svg width="100%" height="120" viewBox="0 0 390 120" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, bottom: 0 }} aria-hidden="true">
          <path d="M0 120 L70 50 L120 90 L190 20 L260 85 L310 45 L390 110 L390 120 Z" fill="rgba(255,255,255,.14)" />
          <path d="M0 120 L90 80 L160 110 L240 60 L330 105 L390 85 L390 120 Z" fill="rgba(255,255,255,.12)" />
        </svg>
        <button className="back" aria-label="Back to deals" onClick={() => router.push('/')}><Icon name="back" color="#15231B" width={2.2} /></button>
        <div className="big">
          <span className="pill" style={{ background: 'rgba(0,0,0,.28)' }}>{timeLeft(deal.ends_at)}</span>
          <div style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 54, lineHeight: 1, marginTop: 10 }}>
            {deal.badge} <span style={{ fontSize: 22 }}>{deal.badge_sub}</span>
          </div>
        </div>
      </div>
      <main className="v-body" style={{ paddingBottom: 24 }}>
        <div>
          <div className="biz" style={{ fontSize: 13 }}>{deal.businesses?.name}</div>
          <h1 style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>{deal.title}</h1>
        </div>
        <div className="tags">
          <span className="pill" style={{ background: 'var(--peach)', color: '#9A3412' }}>{deal.coupon_limit} coupons total</span>
          {deal.is_indoor ? <span className="pill" style={{ background: 'var(--mint)', color: 'var(--green)' }}>Indoor</span> : null}
          <span className="pill" style={{ background: '#ECEBE5', color: '#3F4943' }}>{deal.businesses?.category}</span>
        </div>
        <div className="box steps">
          <b>How it works</b>
          <div><span className="num">1</span>Tap Claim. Your code saves to this phone.</div>
          <div><span className="num">2</span>Show it at the counter before it expires.</div>
          <div><span className="num">3</span>Pay the deal price. No printing, no booklet.</div>
        </div>
        {deal.fine_print ? <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5, margin: 0 }}>{deal.fine_print}</p> : null}
        {deal.businesses?.address ? (
          <a href={`https://maps.google.com/?q=${encodeURIComponent(deal.businesses.address)}`} target="_blank" rel="noreferrer" style={{ fontSize: 14, fontWeight: 600 }}>
            {deal.businesses.address}
          </a>
        ) : null}
        {error ? <div className="error">{error}</div> : null}
      </main>
      <div className="bottom-bar">
        {deal.deal_price_cents !== null ? (
          <div>
            {deal.regular_price_cents ? <div className="was">{money(deal.regular_price_cents)}</div> : null}
            <div className="now" style={{ fontSize: 24 }}>{money(deal.deal_price_cents)}</div>
          </div>
        ) : null}
        <button className="btn btn-orange" style={{ flex: 1 }} onClick={claim} disabled={busy}>
          {busy ? 'Claiming…' : 'Claim this deal'}
        </button>
      </div>
    </div>
  );
}

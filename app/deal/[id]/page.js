'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { money, timeLeft, visitorToken, partnerSlug, CATEGORY_COLORS } from '@/lib/util';
import { Icon, Ridges, showWas } from '@/components/ui';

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
      <div className="hero" style={{ backgroundColor: color }}>
        <Ridges />
        <button className="back" aria-label="Back to deals" onClick={() => router.push('/')}><Icon name="back" color="#15231B" width={2.2} /></button>
        <div className="big">
          <span className="pill" style={{ background: 'rgba(0,0,0,.28)', backdropFilter: 'blur(6px)' }}><Icon name="clock" size={13} width={2.4} />{timeLeft(deal.ends_at)}</span>
          <div className="hero-num">{deal.badge}<span>{deal.badge_sub}</span></div>
        </div>
      </div>
      <main className="v-body detail-card" style={{ paddingBottom: 24, paddingTop: 24 }}>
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
          <a className="box place-link" href={`https://maps.google.com/?q=${encodeURIComponent(deal.businesses.address)}`} target="_blank" rel="noreferrer">
            <span className="pin"><Icon name="pin" size={20} color="#1E4D35" /></span>
            <span style={{ flex: 1 }}><b style={{ fontSize: 15 }}>{deal.businesses.name}</b><small>{deal.businesses.address}</small></span>
            <Icon name="nav" size={18} color="#5B655F" />
          </a>
        ) : null}
        {error ? <div className="error">{error}</div> : null}
      </main>
      <div className="bottom-bar">
        {deal.deal_price_cents !== null ? (
          <div>
            {showWas(deal) ? <div className="was">{money(deal.regular_price_cents)}</div> : null}
            <div className="now" style={{ fontSize: 26 }}>{money(deal.deal_price_cents)}</div>
          </div>
        ) : null}
        <button className="btn btn-orange" style={{ flex: 1 }} onClick={claim} disabled={busy}>
          {busy ? 'Claiming…' : 'Claim this deal'}
        </button>
      </div>
    </div>
  );
}

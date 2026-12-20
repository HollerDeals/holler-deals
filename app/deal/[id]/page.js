'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { money, timeLeft, visitorToken, partnerSlug, endsSoon, CATEGORY_COLORS } from '@/lib/util';
import { Icon, Ridges, showWas } from '@/components/ui';
import { Bear } from '@/components/scene';
import { SiteFooter, TopNav } from '@/components/site';

export default function DealPage() {
  const { id } = useParams();
  const router = useRouter();
  const [deal, setDeal] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    supabase
      .from('deals')
      .select('*, businesses(name,category,address,phone,website,description)')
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

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) { await navigator.share({ title: deal.title, text: `${deal.title} at ${deal.businesses?.name}`, url }); return; }
      await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  if (deal === undefined) return <div className="site"><div className="deal-loading"><div className="sk" style={{ height: 300, borderRadius: 0 }} /></div></div>;
  if (deal === null || deal.status !== 'live' || new Date(deal.ends_at) < new Date()) {
    return (
      <div className="site">
        <div className="page-hero slim"><TopNav /></div>
        <main className="wrap ended">
          <Bear size={110} wave />
          <h1>This deal has ended</h1>
          <p>It was popular. New deals drop all day, so there’s plenty more to see.</p>
          <Link href="/" className="btn btn-orange">See today’s deals</Link>
        </main>
        <SiteFooter />
      </div>
    );
  }
  const color = CATEGORY_COLORS[deal.businesses?.category] || '#C2410C';
  const b = deal.businesses || {};
  const soon = endsSoon(deal.ends_at);

  return (
    <div className="site deal-site">
      <div className="deal-hero" style={{ backgroundColor: color }}>
        <Ridges />
        <TopNav />
        <div className="wrap deal-hero-inner">
          <button className="back" aria-label="Back to deals" onClick={() => (history.length > 1 ? router.back() : router.push('/'))}><Icon name="back" color="#15231B" width={2.2} /></button>
          <div className="big">
            <span className="pill" style={{ background: 'rgba(0,0,0,.28)', backdropFilter: 'blur(6px)' }}><Icon name="clock" size={13} width={2.4} />{timeLeft(deal.ends_at)}</span>
            <div className="hero-num">{deal.badge}<span>{deal.badge_sub}</span></div>
          </div>
        </div>
      </div>

      <div className="wrap deal-layout">
        <main className="detail-card deal-main">
          <div>
            <div className="biz" style={{ fontSize: 13 }}>{b.name}</div>
            <h1 className="deal-h1">{deal.title}</h1>
          </div>
          <div className="tags">
            <span className="pill" style={{ background: 'var(--peach)', color: '#9A3412' }}>{deal.coupon_limit} coupons total</span>
            {deal.is_indoor ? <span className="pill" style={{ background: 'var(--mint)', color: 'var(--green)' }}>Indoor</span> : null}
            <span className="pill" style={{ background: '#ECEBE5', color: '#3F4943' }}>{b.category}</span>
            {soon ? <span className="pill" style={{ background: '#FDE8E0', color: 'var(--orange-text)' }}><Icon name="bolt" size={12} width={2.4} />Ending soon</span> : null}
          </div>
          {b.description ? <p className="deal-desc">{b.description}</p> : null}
          <div className="box steps">
            <b>How it works</b>
            <div><span className="num">1</span>Tap Claim. Your code saves to this phone.</div>
            <div><span className="num">2</span>Show it at the counter before it expires.</div>
            <div><span className="num">3</span>Pay the deal price. No printing, no booklet.</div>
          </div>
          {deal.fine_print ? <div className="fine"><b>Fine print</b>{deal.fine_print}</div> : null}
          {b.address ? (
            <a className="box place-link" href={`https://maps.google.com/?q=${encodeURIComponent(`${b.name}, ${b.address}`)}`} target="_blank" rel="noreferrer">
              <span className="pin"><Icon name="pin" size={20} color="#1E4D35" /></span>
              <span style={{ flex: 1 }}><b style={{ fontSize: 15 }}>{b.name}</b><small>{b.address}</small></span>
              <span className="link-sm">Directions</span>
            </a>
          ) : null}
        </main>

        <aside className="claim-panel">
          <div className="claim-card">
            <div className="claim-biz">{b.name}</div>
            <div className="claim-title">{deal.title}</div>
            {deal.deal_price_cents !== null ? (
              <div className="claim-price">
                <span className="now">{money(deal.deal_price_cents)}</span>
                {showWas(deal) ? <span className="was">{money(deal.regular_price_cents)}</span> : null}
                {showWas(deal) ? <span className="save">Save {money(deal.regular_price_cents - deal.deal_price_cents)}</span> : null}
              </div>
            ) : <div className="claim-price"><span className="now">{deal.badge} {deal.badge_sub?.toLowerCase()}</span></div>}
            <div className={`claim-time ${soon ? 'urgent' : ''}`}><Icon name="clock" size={14} width={2.4} />{timeLeft(deal.ends_at)}</div>
            {error ? <div className="error">{error}</div> : null}
            <button className="btn btn-orange claim-btn" onClick={claim} disabled={busy}>{busy ? 'Claiming…' : 'Claim this deal'}</button>
            <button className="btn btn-ghost btn-sm" onClick={share}>{copied ? 'Link copied' : 'Share with your group'}</button>
            <p className="claim-note">Free to claim · No account needed</p>
          </div>
        </aside>
      </div>

      <div className="bottom-bar deal-bottom">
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
      <div className="deal-footer"><SiteFooter /></div>
    </div>
  );
}

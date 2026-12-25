'use client';
// "We're slow right now": one tap reposts one of your past deals for the next hour or two.
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { money } from '@/lib/util';
import { Icon } from '@/components/ui';

const LENGTHS = [[1, '1 hour'], [2, '2 hours'], [3, '3 hours']];

export function SlowNow({ business, deals, claimCount, onPosted }) {
  // Past deals worth repeating: one per title, best performers first.
  const options = useMemo(() => {
    const seen = new Map();
    deals
      .filter((d) => d.status !== 'rejected' && d.status !== 'draft')
      .forEach((d) => {
        const key = d.title.trim().toLowerCase();
        const score = claimCount(d.id);
        const prev = seen.get(key);
        if (!prev || score > prev.score) seen.set(key, { deal: d, score });
      });
    return [...seen.values()].sort((a, b) => b.score - a.score || new Date(b.deal.created_at) - new Date(a.deal.created_at)).slice(0, 4);
  }, [deals, claimCount]);

  const [pick, setPick] = useState(0);
  const [hours, setHours] = useState(2);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [err, setErr] = useState('');
  const [trusted, setTrusted] = useState(false);
  useEffect(() => { supabase.rpc('my_business_trusted').then(({ data }) => setTrusted(Boolean(data))); }, []);

  const liveNow = deals.some((d) => (d.status === 'live' || d.status === 'pending_review') && new Date(d.ends_at) > new Date() && new Date(d.starts_at) <= new Date());

  if (!options.length) {
    return (
      <section className="slow-now empty">
        <div className="sn-copy">
          <span className="sn-kicker"><Icon name="bolt" size={15} color="#FFB38A" width={2.4} />Slow right now?</span>
          <h2>Post your first flash deal, and next time it’s one tap.</h2>
          <p>Once you’ve run a deal, this button reposts it for the next hour or two whenever things get quiet.</p>
        </div>
        <Link href="/business/deals/new" className="btn btn-orange">Post a flash deal</Link>
      </section>
    );
  }

  const chosen = options[Math.min(pick, options.length - 1)].deal;

  async function post() {
    setBusy(true); setErr('');
    const now = new Date();
    const ends = new Date(now.getTime() + hours * 3600000);
    const { error } = await supabase.from('deals').insert({
      business_id: business.id,
      title: chosen.title,
      fine_print: chosen.fine_print,
      badge: chosen.badge,
      badge_sub: chosen.badge_sub,
      regular_price_cents: chosen.regular_price_cents,
      deal_price_cents: chosen.deal_price_cents,
      is_indoor: chosen.is_indoor,
      starts_at: now.toISOString(),
      ends_at: ends.toISOString(),
      coupon_limit: chosen.coupon_limit || 25,
      text_alert: false,
      status: 'pending_review',
    });
    setBusy(false);
    if (error) { setErr(error.message); return; }
    setDone({ title: chosen.title, ends });
    onPosted?.();
  }

  if (done) {
    return (
      <section className="slow-now sent" role="status">
        <span className="sn-check"><Icon name="check" size={26} color="#fff" width={3} /></span>
        <div className="sn-copy">
          <span className="sn-kicker">{trusted ? 'Live now' : 'Sent'}</span>
          <h2>{done.title}</h2>
          <p>Running until {done.ends.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}. {trusted ? 'It’s live now, so visitors in town can see it.' : 'Holler gives it a quick check, then visitors in town see it right away. It shows as “In review” below until then.'}</p>
        </div>
        <button className="btn btn-glass btn-sm" onClick={() => setDone(null)}>Done</button>
      </section>
    );
  }

  return (
    <section className="slow-now">
      <div className="sn-copy">
        <span className="sn-kicker"><Icon name="bolt" size={15} color="#FFB38A" width={2.4} />Slow right now?</span>
        <h2>Bring in visitors in the next hour.</h2>
        <p>{liveNow ? 'You already have a deal running. Add another to pull in more people.' : 'Repost one of your deals for a short window. Visitors already in town see it as soon as it’s live.'}</p>
      </div>
      <div className="sn-form">
        <div className="sn-deals" role="radiogroup" aria-label="Deal to repost">
          {options.map(({ deal, score }, i) => (
            <button key={deal.id} role="radio" aria-checked={pick === i} className={`sn-deal ${pick === i ? 'on' : ''}`} onClick={() => setPick(i)}>
              <span className="sn-badge">{deal.badge}{deal.badge_sub ? <small>{deal.badge_sub}</small> : null}</span>
              <span className="sn-deal-t">
                <b>{deal.title}</b>
                <small>{deal.deal_price_cents !== null ? money(deal.deal_price_cents) : 'Free'} · {deal.coupon_limit} coupons{score ? ` · ${score} claimed last time` : ''}</small>
              </span>
            </button>
          ))}
        </div>
        <div className="sn-row">
          <div className="sn-len" role="radiogroup" aria-label="How long">
            {LENGTHS.map(([h, label]) => (
              <button key={h} role="radio" aria-checked={hours === h} className={hours === h ? 'on' : ''} onClick={() => setHours(h)}>{label}</button>
            ))}
          </div>
          <button className="btn btn-orange sn-go" onClick={post} disabled={busy}>{busy ? 'Posting…' : 'Post it now'}<Icon name="arrow" color="#fff" size={18} /></button>
        </div>
        {err ? <div className="error">{err}</div> : null}
      </div>
    </section>
  );
}

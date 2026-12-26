'use client';
// "Our plan": a short list of deals a group wants to do, sent to the group chat as one link.
// Everyone who opens it claims their own coupons; nothing to sign up for.
import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { TopNav, SiteFooter } from '@/components/site';
import { TabBar } from '@/components/ui';
import { LiveTiles } from '@/components/deals';
import { Mascot } from '@/components/mascot';
import { getPlan, togglePlan, myRef } from '@/lib/growth';

export default function PlanPage() {
  return <Suspense fallback={null}><Plan /></Suspense>;
}

function Plan() {
  const params = useSearchParams();
  const shared = useMemo(() => (params.get('d') || '').split(',').filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 12), [params]);
  const isShared = shared.length > 0;
  const [mine, setMine] = useState([]);
  const [deals, setDeals] = useState(null);
  const [copied, setCopied] = useState(false);
  const ids = isShared ? shared : mine;

  useEffect(() => {
    const load = () => setMine(getPlan());
    load();
    window.addEventListener('holler:plan', load);
    return () => window.removeEventListener('holler:plan', load);
  }, []);

  useEffect(() => {
    if (!ids.length) { setDeals([]); return; }
    supabase.from('deals').select('id,title,badge,badge_sub,regular_price_cents,deal_price_cents,is_indoor,starts_at,ends_at,business_id,businesses(name,category,address,photo_path)')
      .in('id', ids).then(({ data }) => setDeals(data || []));
  }, [ids.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  const now = new Date();
  const live = (deals || []).filter((d) => new Date(d.starts_at) <= now && new Date(d.ends_at) > now);
  const gone = ids.length - live.length - (deals || []).filter((d) => new Date(d.starts_at) > now).length;
  const link = `https://hollerdeals.com/plan?d=${ids.join(',')}&ref=${typeof window !== 'undefined' ? myRef() : ''}`;

  async function send() {
    const text = `Here’s our plan for today. Each of us can grab our own coupon (free, no app):`;
    try {
      if (navigator.share) { await navigator.share({ title: 'Our Smokies plan', text, url: link }); return; }
      await navigator.clipboard.writeText(`${text} ${link}`); setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch { /* cancelled */ }
  }
  function keepAll() { shared.forEach((id) => { if (!getPlan().includes(id)) togglePlan(id); }); }

  return (
    <div className="site">
      <div className="page-hero slim"><TopNav /></div>
      <main className="wrap plan-page">
        <header className="plan-head">
          <Mascot pose="wave" size={88} decorative />
          <div>
            <div className="eyebrow">{isShared ? 'Your group sent you this' : 'Our plan'}</div>
            <h1>{isShared ? 'Here’s the plan' : 'Plan the day together'}</h1>
            <p>{isShared ? 'Tap a deal to grab your own coupon. Everyone in the group can claim one.' : 'Add deals with “Add to our plan”, then send one link to your group chat. Everyone grabs their own coupon.'}</p>
          </div>
        </header>

        {deals === null ? <div className="skeleton-block" /> : ids.length === 0 ? (
          <div className="plan-empty">
            <p>Nothing in the plan yet. Open any deal and tap <b>+ Add to our plan</b>.</p>
            <Link href="/" className="btn btn-orange">Browse today’s deals</Link>
          </div>
        ) : (
          <>
            <div className="plan-actions">
              {isShared ? (
                <button type="button" className="btn btn-orange" onClick={keepAll}>Save these to my plan</button>
              ) : (
                <button type="button" className="btn btn-orange" onClick={send} disabled={!live.length}>{copied ? 'Link copied, paste it in the group chat' : 'Send our plan to the group'}</button>
              )}
              <Link href="/" className="btn btn-ghost">Add more deals</Link>
            </div>
            {live.length ? <LiveTiles deals={live} /> : <p className="sub">These deals have ended. New ones drop all day.</p>}
            {gone > 0 ? <p className="plan-gone">{gone} {gone === 1 ? 'deal has' : 'deals have'} ended since {isShared ? 'this was sent' : 'you added them'}.</p> : null}
            {!isShared && live.length ? (
              <ul className="plan-list">
                {live.map((d) => <li key={d.id}><span>{d.title}<small>{d.businesses?.name}</small></span><button type="button" onClick={() => togglePlan(d.id)}>Remove</button></li>)}
              </ul>
            ) : null}
          </>
        )}
      </main>
      <SiteFooter />
      <TabBar />
    </div>
  );
}

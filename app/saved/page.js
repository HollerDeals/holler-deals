'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { visitorToken, timeLeft, formatTime } from '@/lib/util';
import { Icon, PreviewBar, TabBar } from '@/components/ui';
import { SkyScene } from '@/components/scene';
import { SiteFooter, TopNav } from '@/components/site';
import { Mascot } from '@/components/mascot';
import { getFollows, toggleFollow } from '@/lib/follows';
import { PassItOn } from '@/components/pass-it-on';

export default function Saved() {
  const [claims, setClaims] = useState(null);

  useEffect(() => {
    supabase.rpc('my_claims', { p_visitor_token: visitorToken() }).then(({ data }) => setClaims(data || []));
  }, []);

  const now = new Date();
  const ready = (claims || []).filter((c) => !c.redeemed_at && new Date(c.ends_at) > now);
  const past = (claims || []).filter((c) => c.redeemed_at || new Date(c.ends_at) <= now);
  // Money saved on coupons actually used at the counter.
  const used = (claims || []).filter((c) => c.redeemed_at);
  const saved = used.reduce((sum, c) => sum + (c.regular_price_cents && c.deal_price_cents !== null ? Math.max(0, c.regular_price_cents - c.deal_price_cents) : 0), 0);
  const places = new Set(used.map((c) => c.business_name)).size;

  return (
    <div className="site">
      <PreviewBar />
      <header className="home-hero saved-hero">
        <SkyScene height={140} />
        <TopNav />
        <div className="wrap hero-inner">
          <div className="hello-sub">Your coupons</div>
          <h1>My coupons</h1>
          <p className="hero-lede">Saved on this phone. Tap one and show it at the counter.</p>
        </div>
      </header>
      <main className="wrap home-main">
        {claims === null ? <div className="deal-grid">{[0, 1, 2].map((n) => <div key={n} className="deal skeleton"><div className="sk sk-badge" /><div className="deal-mid" style={{ gap: 8 }}><div className="sk" style={{ width: '60%', height: 12 }} /><div className="sk" style={{ width: '40%', height: 10 }} /></div></div>)}</div> : null}
        {used.length > 0 ? (
          <section className="savings" aria-label="Your Holler savings">
            <div className="sv-main">
              <small>You’ve saved</small>
              <b>{saved > 0 ? `$${(saved / 100).toFixed(saved % 100 ? 2 : 0)}` : `${used.length} deal${used.length === 1 ? '' : 's'}`}</b>
              <span>{used.length} coupon{used.length === 1 ? '' : 's'} used at {places} {places === 1 ? 'place' : 'places'} with Holler</span>
            </div>
            <Mascot pose="cheer" size={92} className="sv-bear" />
          </section>
        ) : null}
        {claims && claims.length === 0 ? (
          <div className="empty">
            <Mascot pose="sneak" size={140} style={{ margin: '0 auto 8px', display: 'block' }} />
            <b>No coupons yet</b>
            Claim a deal and it lands here, ready to show at the counter.
            <div style={{ marginTop: 18 }}><Link href="/" className="btn btn-hot btn-sm">Browse today’s deals</Link></div>
          </div>
        ) : null}
        {ready.length > 0 && (
          <section>
            <div className="shead"><div><h2><i className="live-dot" />Ready to use</h2><p>{ready.length} {ready.length === 1 ? 'coupon' : 'coupons'} on this phone</p></div></div>
            <div className="pass-grid">{ready.map((c, i) => <SavedCard key={c.claim_id} c={c} i={i} status="ready" />)}</div>
          </section>
        )}
        {past.length > 0 && (
          <section>
            <div className="shead"><div><h2>Used and expired</h2></div></div>
            <div className="pass-grid">{past.map((c, i) => <SavedCard key={c.claim_id} c={c} i={i} status={c.redeemed_at ? 'used' : 'expired'} />)}</div>
          </section>
        )}
        <FollowedPlaces />
        <PassItOn saved={saved} />
      </main>
      <SiteFooter />
      <TabBar active="saved" />
    </div>
  );
}

function SavedCard({ c, i, status }) {
  const ready = status === 'ready';
  return (
    <Link href={`/coupon/${c.code}`} className={`pass ${ready ? '' : 'pass-off'}`} style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
      <div className="pass-stub">
        <b>{c.badge}</b>
        {c.badge_sub ? <small>{c.badge_sub}</small> : null}
      </div>
      <div className="pass-body">
        <span className="t-biz">{c.business_name}</span>
        <span className="t-title">{c.title}</span>
        <span className="pass-foot">
          <span className="pass-code">{c.code}</span>
          <span className={`pass-when ${ready ? 'soon' : ''}`}>{ready ? timeLeft(c.ends_at) : status === 'used' ? `Used ${formatTime(c.redeemed_at)}` : 'Expired'}</span>
        </span>
      </div>
      {ready ? <span className="pass-go" aria-hidden="true"><Icon name="arrow" size={18} color="#fff" width={2.4} /></span> : <span className="status s-ended">{status === 'used' ? 'Used' : 'Expired'}</span>}
    </Link>
  );
}

// Places this visitor follows on this phone, with their live deal count and an unfollow button.
function FollowedPlaces() {
  const [list, setList] = useState([]);
  const [live, setLive] = useState({});
  useEffect(() => {
    const f = getFollows();
    setList(f);
    if (!f.length) return;
    const now = new Date().toISOString();
    supabase.from('deals').select('id,business_id').eq('status', 'live').lte('starts_at', now).gt('ends_at', now).in('business_id', f.map((x) => x.id))
      .then(({ data }) => {
        const m = {};
        (data || []).forEach((d) => { m[d.business_id] = m[d.business_id] || d.id; });
        setLive(m);
      });
  }, []);
  if (!list.length) return null;
  return (
    <section>
      <div className="shead"><div><h2>Places you follow</h2><p>Their new deals show first on the home page, on this phone.</p></div></div>
      <ul className="follow-list">
        {list.map((f) => (
          <li key={f.id}>
            <b>{f.name}</b>
            {live[f.id] ? <Link href={`/deal/${live[f.id]}`} className="fl-live"><i className="live-dot" />Deal live now</Link> : <span className="fl-none">No deal right now</span>}
            <button type="button" onClick={() => { toggleFollow(f.id, f.name); setList(getFollows()); }}>Unfollow</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

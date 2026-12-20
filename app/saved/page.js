'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { visitorToken, timeLeft, formatTime } from '@/lib/util';
import { Icon, PreviewBar, TabBar } from '@/components/ui';
import { Bear, SkyScene } from '@/components/scene';
import { SiteFooter, TopNav } from '@/components/site';

export default function Saved() {
  const [claims, setClaims] = useState(null);

  useEffect(() => {
    supabase.rpc('my_claims', { p_visitor_token: visitorToken() }).then(({ data }) => setClaims(data || []));
  }, []);

  const now = new Date();
  const ready = (claims || []).filter((c) => !c.redeemed_at && new Date(c.ends_at) > now);
  const past = (claims || []).filter((c) => c.redeemed_at || new Date(c.ends_at) <= now);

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
        {claims && claims.length === 0 ? (
          <div className="empty">
            <Bear size={100} wave style={{ margin: '0 auto 8px', display: 'block' }} />
            <b>No coupons yet</b>
            Claim a deal and it lands here, ready to show at the counter.
            <div style={{ marginTop: 18 }}><Link href="/" className="btn btn-orange btn-sm">Browse today’s deals</Link></div>
          </div>
        ) : null}
        {ready.length > 0 && (
          <section>
            <div className="sec-title"><h2><span className="dot" />Ready to use</h2><span>{ready.length} {ready.length === 1 ? 'coupon' : 'coupons'}</span></div>
            <div className="deal-grid">{ready.map((c, i) => <SavedCard key={c.claim_id} c={c} i={i} status="ready" />)}</div>
          </section>
        )}
        {past.length > 0 && (
          <section>
            <div className="sec-title"><h2>Used and expired</h2></div>
            <div className="deal-grid">{past.map((c, i) => <SavedCard key={c.claim_id} c={c} i={i} status={c.redeemed_at ? 'used' : 'expired'} />)}</div>
          </section>
        )}
      </main>
      <SiteFooter />
      <TabBar active="saved" />
    </div>
  );
}

function SavedCard({ c, i, status }) {
  const label = { ready: 'Ready', used: 'Used', expired: 'Expired' }[status];
  return (
    <Link href={`/coupon/${c.code}`} className={`deal saved-card ${status !== 'ready' ? 'faded' : ''}`} style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
      <div className="badge" style={{ '--c': status === 'ready' ? '#1E4D35' : '#8A938D' }}>{c.badge}{c.badge_sub ? <small>{c.badge_sub}</small> : null}</div>
      <div className="deal-mid">
        <div className="biz">{c.business_name}</div>
        <div className="deal-title">{c.title}</div>
        <div className="meta">
          <span className="code-chip">{c.code}</span>
          <span className={status === 'ready' ? 'urgent' : ''}>{status === 'ready' ? timeLeft(c.ends_at) : status === 'used' ? `Used ${formatTime(c.redeemed_at)}` : 'Expired'}</span>
        </div>
      </div>
      <span className={`status ${status === 'ready' ? 's-live' : 's-ended'}`}>{label}</span>
      {status === 'ready' ? <Icon name="arrow" size={18} color="#5B655F" /> : null}
    </Link>
  );
}

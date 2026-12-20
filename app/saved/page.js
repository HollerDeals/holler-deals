'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { visitorToken, timeLeft } from '@/lib/util';
import { Icon, PreviewBar, TabBar } from '@/components/ui';
import { Bear, SkyScene } from '@/components/scene';

export default function Saved() {
  const [claims, setClaims] = useState(null);

  useEffect(() => {
    supabase.rpc('my_claims', { p_visitor_token: visitorToken() }).then(({ data }) => setClaims(data || []));
  }, []);

  return (
    <div className="phone">
      <PreviewBar />
      <header className="v-header" style={{ paddingTop: 28, paddingBottom: 64 }}>
        <SkyScene height={120} />
        <div className="hello">
          <div className="hello-sub">Your coupons</div>
          <h1>Saved deals</h1>
          <div style={{ fontSize: 14, color: '#D7E6DC' }}>Tap one and show it at the counter</div>
        </div>
      </header>
      <main className="v-body">
        {claims === null ? <div className="empty">Loading…</div> : null}
        {claims && claims.length === 0 ? (
          <div className="empty"><Bear size={92} wave style={{ margin: '0 auto 8px', display: 'block' }} /><b>Nothing saved yet</b>Claim a deal and it lands here, ready to show at the counter.<div style={{ marginTop: 18 }}><Link href="/" className="btn btn-orange btn-sm">Browse today’s deals</Link></div></div>
        ) : null}
        {(claims || []).map((c, i) => {
          const used = !!c.redeemed_at;
          const expired = !used && new Date(c.ends_at) < new Date();
          return (
            <Link key={c.claim_id} href={`/coupon/${c.code}`} className="deal" style={{ padding: 14, animationDelay: `${Math.min(i, 8) * 45}ms` }}>
              <div className="badge" style={{ width: 52, height: 52, fontSize: 13, '--c': used || expired ? '#8A938D' : '#1E4D35' }}>{c.badge}</div>
              <div className="deal-mid">
                <div style={{ fontWeight: 600, fontSize: 15 }}>{c.title}</div>
                <div className="meta">{c.business_name} · Code {c.code}</div>
              </div>
              <span className={`status ${used || expired ? 's-ended' : 's-live'}`}>{used ? 'Used' : expired ? 'Expired' : 'Ready'}</span>
            </Link>
          );
        })}
      </main>
      <TabBar active="saved" />
    </div>
  );
}

'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { visitorToken, timeLeft } from '@/lib/util';
import { PreviewBar, TabBar } from '@/components/ui';

export default function Saved() {
  const [claims, setClaims] = useState(null);

  useEffect(() => {
    supabase.rpc('my_claims', { p_visitor_token: visitorToken() }).then(({ data }) => setClaims(data || []));
  }, []);

  return (
    <div className="phone">
      <PreviewBar />
      <header className="v-header" style={{ paddingTop: 24, paddingBottom: 18 }}>
        <h1 style={{ fontSize: 28 }}>Saved deals</h1>
        <div style={{ fontSize: 13, color: '#D7E6DC', marginTop: -8 }}>Show these at the counter</div>
      </header>
      <main className="v-body">
        {claims === null ? <div className="empty">Loading…</div> : null}
        {claims && claims.length === 0 ? (
          <div className="empty"><b>Nothing saved yet</b>Claim a deal and it lands here, ready to show at the counter.</div>
        ) : null}
        {(claims || []).map((c) => {
          const used = !!c.redeemed_at;
          const expired = !used && new Date(c.ends_at) < new Date();
          return (
            <Link key={c.claim_id} href={`/coupon/${c.code}`} className="deal" style={{ padding: 14 }}>
              <div className="badge" style={{ width: 48, height: 48, fontSize: 13, background: 'var(--green)' }}>{c.badge}</div>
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

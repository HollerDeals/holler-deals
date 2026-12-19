'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { endsSoon } from '@/lib/util';
import { DealCard, Icon, LogoMark, PreviewBar, TabBar } from '@/components/ui';

const CATS = ['All', 'Attraction', 'Restaurant', 'Show', 'Outdoors', 'Shop'];
const CAT_LABEL = { All: 'All', Attraction: 'Attractions', Restaurant: 'Food', Show: 'Shows', Outdoors: 'Outdoors', Shop: 'Shops' };

export default function Home() {
  const [deals, setDeals] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');

  useEffect(() => {
    supabase
      .from('deals')
      .select('id,title,badge,badge_sub,regular_price_cents,deal_price_cents,is_indoor,ends_at,businesses(name,category)')
      .eq('status', 'live')
      .gt('ends_at', new Date().toISOString())
      .lte('starts_at', new Date().toISOString())
      .order('ends_at', { ascending: true })
      .then(({ data, error }) => {
        if (error) setError('Deals could not load. Please refresh.');
        setDeals(data || []);
      });
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (deals || []).filter((d) => {
      const inCat = cat === 'All' || d.businesses?.category === cat;
      const text = `${d.title} ${d.businesses?.name} ${d.businesses?.category}`.toLowerCase();
      return inCat && (!term || text.includes(term));
    });
  }, [deals, q, cat]);

  const live = filtered.filter((d) => endsSoon(d.ends_at));
  const more = filtered.filter((d) => !endsSoon(d.ends_at));

  return (
    <div className="phone">
      <PreviewBar />
      <header className="v-header">
        <div className="v-top">
          <Link href="/" className="logo"><LogoMark />Holler</Link>
          <div className="place"><Icon name="pin" size={14} />Pigeon Forge, TN</div>
        </div>
        <label className="search">
          <Icon name="search" size={18} color="#5B655F" />
          <span style={{ position: 'absolute', left: -9999 }}>Search deals</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search go-karts, pancakes, shows…" />
        </label>
      </header>
      <div className="chips">
        {CATS.map((c) => (
          <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{CAT_LABEL[c]}</button>
        ))}
      </div>

      <main className="v-body">
        {error ? <div className="error">{error}</div> : null}
        {deals === null ? <div className="empty">Loading today’s deals…</div> : null}

        {live.length > 0 && (
          <>
            <div className="sec-title"><h2><span className="dot" />Live right now</h2><span>Ending within hours</span></div>
            {live.map((d) => <DealCard key={d.id} deal={d} />)}
          </>
        )}
        {more.length > 0 && (
          <>
            <div className="sec-title"><h2>More deals</h2></div>
            {more.map((d) => <DealCard key={d.id} deal={d} />)}
          </>
        )}
        {deals !== null && filtered.length === 0 && (
          <div className="empty"><b>No deals match that yet</b>Try another search. We’ll holler when one drops.</div>
        )}

        <Link href="/business" className="biz-link" style={{ marginTop: 8 }}>
          <span><b>Own a business here?</b><span>Fill slow hours with a flash deal</span></span>
          <Icon name="arrow" size={22} color="#fff" />
        </Link>
      </main>
      <TabBar active="deals" />
    </div>
  );
}

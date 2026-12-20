'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { endsSoon } from '@/lib/util';
import { DealCard, DealSkeleton, Icon, LogoMark, PreviewBar, Ridges, TabBar } from '@/components/ui';
import { Bear, SkyScene } from '@/components/scene';

const CATS = ['All', 'Attraction', 'Restaurant', 'Show', 'Outdoors', 'Shop'];
const CAT_LABEL = { All: 'All deals', Attraction: 'Attractions', Restaurant: 'Food', Show: 'Shows', Outdoors: 'Outdoors', Shop: 'Shops' };

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Home() {
  const [deals, setDeals] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [hello, setHello] = useState('Hey there');

  useEffect(() => {
    setHello(greeting());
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
  let i = 0;

  return (
    <div className="phone">
      <PreviewBar />
      <header className="v-header">
        <SkyScene bear />
        <div className="v-top">
          <Link href="/" className="logo"><LogoMark />Holler</Link>
          <div className="place"><Icon name="pin" size={14} />Pigeon Forge, TN</div>
        </div>
        <div className="hello">
          <div className="hello-sub">{hello}, y’all</div>
          <h1>What are we doing today?</h1>
          {deals ? (
            <span className="live-count"><span className="pulse" />{deals.length} deals live right now</span>
          ) : (
            <span className="live-count" style={{ opacity: 0.6 }}><span className="pulse" />Checking what’s live…</span>
          )}
        </div>
        <label className="search">
          <Icon name="search" size={18} color="#5B655F" />
          <span className="sr-only">Search deals</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Go-karts, pancakes, shows…" />
          {q ? <button type="button" className="clear" aria-label="Clear search" onClick={() => setQ('')}>×</button> : null}
        </label>
      </header>
      <div className="chips" role="tablist" aria-label="Categories">
        {CATS.map((c) => (
          <button key={c} role="tab" aria-selected={cat === c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{CAT_LABEL[c]}</button>
        ))}
      </div>

      <main className="v-body">
        {error ? <div className="error">{error}</div> : null}
        {deals === null ? (
          <>
            <div className="sec-title"><h2><span className="dot" />Live right now</h2></div>
            {[0, 1, 2, 3].map((n) => <DealSkeleton key={n} />)}
          </>
        ) : null}

        {live.length > 0 && (
          <>
            <div className="sec-title"><h2><span className="dot" />Live right now</h2><span>Ending within hours</span></div>
            {live.map((d) => <DealCard key={d.id} deal={d} index={i++} />)}
          </>
        )}
        {more.length > 0 && (
          <>
            <div className="sec-title"><h2>More deals this week</h2></div>
            {more.map((d) => <DealCard key={d.id} deal={d} index={i++} />)}
          </>
        )}
        {deals !== null && filtered.length === 0 && (
          <div className="empty">
            <Bear size={92} style={{ margin: '0 auto 8px', display: 'block' }} />
            <b>No deals match that yet</b>Try another search. We’ll holler when one drops.
          </div>
        )}

        <Link href="/business" className="biz-link">
          <Ridges small />
          <span style={{ position: 'relative' }}><b>Own a business here?</b><span>Fill slow hours with a flash deal</span></span>
          <span className="biz-arrow"><Icon name="arrow" size={20} color="#15231B" width={2.4} /></span>
        </Link>
      </main>
      <TabBar active="deals" />
    </div>
  );
}

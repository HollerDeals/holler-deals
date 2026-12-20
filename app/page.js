'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { endsSoon } from '@/lib/util';
import { DealCard, DealSkeleton, Icon, PreviewBar, TabBar } from '@/components/ui';
import { Bear, SkyScene } from '@/components/scene';
import { HeroPhone, SiteFooter, TopNav } from '@/components/site';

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
    <div className="site">
      <PreviewBar />
      <header className="home-hero">
        <SkyScene bear height={240} />
        <TopNav />
        <div className="wrap hero-inner">
          <HeroPhone />
          <div className="hello-sub">{hello}, y’all</div>
          <h1>What are we doing today?</h1>
          <p className="hero-lede">Live deals from attractions, restaurants and shows across Pigeon Forge, Gatlinburg and Sevierville. Claim on your phone, show it at the counter.</p>
          <label className="search hero-search">
            <Icon name="search" size={20} color="#5B655F" />
            <span className="sr-only">Search deals</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search go-karts, pancakes, dinner shows…" />
            {q ? <button type="button" className="clear" aria-label="Clear search" onClick={() => setQ('')}>×</button> : null}
          </label>
          <span className="live-count">
            <span className="pulse" />
            {deals ? `${deals.length} deals live right now` : 'Checking what’s live…'}
          </span>
        </div>
      </header>

      <div className="chips-bar">
        <div className="wrap chips" role="tablist" aria-label="Categories">
          {CATS.map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{CAT_LABEL[c]}</button>
          ))}
        </div>
      </div>

      <main className="wrap home-main">
        {error ? <div className="error">{error}</div> : null}
        {deals === null ? (
          <section>
            <div className="sec-title"><h2><span className="dot" />Live right now</h2></div>
            <div className="deal-grid">{[0, 1, 2, 3, 4, 5].map((n) => <DealSkeleton key={n} />)}</div>
          </section>
        ) : null}

        {live.length > 0 && (
          <section>
            <div className="sec-title"><h2><span className="dot" />Live right now</h2><span>Ending within hours. Grab them while they last.</span></div>
            <div className="deal-grid">{live.map((d) => <DealCard key={d.id} deal={d} index={i++} />)}</div>
          </section>
        )}
        {more.length > 0 && (
          <section>
            <div className="sec-title"><h2>More deals this week</h2><span>{more.length} {more.length === 1 ? 'deal' : 'deals'}</span></div>
            <div className="deal-grid">{more.map((d) => <DealCard key={d.id} deal={d} index={i++} />)}</div>
          </section>
        )}
        {deals !== null && filtered.length === 0 && (
          <div className="empty">
            <Bear size={96} style={{ margin: '0 auto 8px', display: 'block' }} />
            <b>No deals match that yet</b>Try another search. We’ll holler when one drops.
          </div>
        )}

        <section className="how">
          <h2>How Holler works</h2>
          <div className="how-grid">
            {[
              ['search', 'Find a deal', 'Browse live deals or search for what you’re in the mood for. New ones drop all day.'],
              ['tag', 'Claim it free', 'Tap claim and your coupon saves to your phone. No account, no app to download.'],
              ['check', 'Show it at the counter', 'Staff check your code in seconds. You pay the deal price. That’s it.'],
            ].map(([icon, title, text], n) => (
              <div key={title} className="how-step">
                <span className="how-num">{n + 1}</span>
                <span className="how-icon"><Icon name={icon} size={22} color="#C2410C" width={2.2} /></span>
                <b>{title}</b>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>

        <Link href="/for-business" className="biz-band">
          <SkyScene height={120} />
          <div className="biz-band-inner">
            <div>
              <div className="eyebrow light">For local businesses</div>
              <b>Slow afternoon? Fill it in minutes.</b>
              <span>Post a flash deal and visitors already in town see it right away. Founding members pay no Holler fees.</span>
            </div>
            <span className="btn btn-orange">See how it works <Icon name="arrow" color="#fff" size={18} /></span>
          </div>
        </Link>
      </main>
      <SiteFooter />
      <TabBar active="deals" />
    </div>
  );
}

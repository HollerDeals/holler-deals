'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { makeMatcher } from '@/lib/search';
import { Icon, PreviewBar, TabBar } from '@/components/ui';
import { SkyScene } from '@/components/scene';
import { SiteFooter, TopNav } from '@/components/site';
import { CAT, CatIcon } from '@/components/deals';
import { Mascot, PawTrail } from '@/components/mascot';
import { ReportLink } from '@/components/report';
import dynamic from 'next/dynamic';

const SmokiesMap = dynamic(() => import('@/components/smokies-map'), { ssr: false, loading: () => <div className="smap" style={{ height: 560 }}><div className="smap-wait"><i className="live-dot" />Loading the map…</div></div> });

const CATS = [
  ['Attraction', 'Attractions'],
  ['Outdoors', 'Outdoors'],
  ['Show', 'Shows'],
  ['Restaurant', 'Food & drink'],
  ['Shop', 'Shopping'],
];
const TOWNS = ['Pigeon Forge', 'Gatlinburg', 'Sevierville'];
const SUB_ORDER = ['Theme parks', 'Mountain coasters', 'Go-karts', 'Mini golf', 'Museums & exhibits', 'Aquariums & zoos', 'Water parks',
  'Sky lifts & views', 'Arcades & fun centers', 'Escape rooms & laser tag', 'Haunted & mirror mazes', 'Historic sites', 'Old time photos',
  'Ziplines & ropes', 'Off-road & jeep tours', 'Rafting', 'Horseback riding', 'Tours & rides', 'Golf',
  'Dinner shows', 'Comedy & magic', 'Music & variety',
  'Breakfast', 'Southern & comfort', 'BBQ', 'Steak & seafood', 'Pizza & Italian', 'Mexican', 'Asian', 'Casual American', 'Sweets & coffee', 'Wineries & distilleries',
  'Shopping centers', 'Shops'];
const SEC_BEAR = { 'Mountain coasters': 'coaster', 'Go-karts': 'kart', Breakfast: 'pancakes' };
const rank = (s) => { const i = SUB_ORDER.indexOf(s); return i < 0 ? 99 : i; };
const label = (c) => (CATS.find(([k]) => k === c) || [c, c])[1];
const href = (w) => (w ? (w.startsWith('http') ? w : `https://${w}`) : null);
const maps = (p) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name} ${p.address || ''} ${p.town} TN`)}`;

function Place({ p, hasDeals }) {
  const c = CAT[p.category] || CAT.Attraction;
  return (
    <article className="dcard">
      <span className="dc-icon" style={{ '--a': c.a, '--b': c.b }}><CatIcon name={c.icon} size={22} color="#fff" width={2} /></span>
      <div className="dc-body">
        <span className="dc-type">{p.subcategory} · {p.town}</span>
        <b className="dc-name">{p.name}</b>
        {p.address ? <span className="dc-addr">{p.address}</span> : null}
        <div className="dc-actions">
          {hasDeals ? <Link href="/" className="dc-deal"><i className="live-dot" />Deals live</Link> : p.business_id ? <span className="dc-member">On Holler</span> : null}
          {p.slug ? <Link href={`/places/${p.slug}`}>Details</Link> : null}
          {p.website ? <a href={href(p.website)} target="_blank" rel="noopener noreferrer">Website<Icon name="arrow" size={13} width={2.4} /></a> : null}
          <a href={maps(p)} target="_blank" rel="noopener noreferrer">Directions</a>
        </div>
        <ReportLink place={p} />
      </div>
    </article>
  );
}

export default function Explore() {
  const [rows, setRows] = useState(null);
  const [live, setLive] = useState(new Set());
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [sub, setSub] = useState('');
  const [town, setTown] = useState('');
  const [view, setView] = useState('list');
  const [dealsOnly, setDealsOnly] = useState(false);
  const [sel, setSel] = useState(null);
  const [deals, setDeals] = useState({});

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('view') === 'map') setView('map');
    supabase.from('directory').select('id,slug,name,town,category,subcategory,address,website,business_id,lat,lng').eq('is_active', true).order('name')
      .then(({ data, error }) => { if (error) setError('The directory could not load. Please refresh.'); setRows(data || []); });
    supabase.from('deals').select('id,title,badge,badge_sub,business_id,ends_at').eq('status', 'live').lte('starts_at', new Date().toISOString()).gt('ends_at', new Date().toISOString()).order('ends_at')
      .then(({ data }) => {
        const by = {};
        (data || []).forEach((d) => { if (!by[d.business_id]) by[d.business_id] = d; });
        setDeals(by);
        setLive(new Set(Object.keys(by)));
      });
  }, []);

  const base = useMemo(() => {
    const match = makeMatcher(q);
    return (rows || []).filter((p) => (!town || p.town === town)
      && match(`${p.name} ${p.subcategory || ''} ${p.category} ${label(p.category)} ${p.address || ''}`));
  }, [rows, q, town]);
  const inCat = base.filter((p) => (!cat || p.category === cat) && (!dealsOnly || (p.business_id && live.has(p.business_id))));
  // Places on Holler come first (live deals, then members), then everyone else A to Z.
  const shown = useMemo(() => inCat.filter((p) => !sub || p.subcategory === sub)
    .map((p, i) => ({ p, i, r: p.business_id ? (live.has(p.business_id) ? 0 : 1) : 2 }))
    .sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.p), [rows, q, town, cat, sub, dealsOnly, live]); // eslint-disable-line react-hooks/exhaustive-deps
  const onMap = shown.filter((p) => Number.isFinite(p.lat)).length;
  const switchView = (v) => {
    setView(v); setSel(null);
    try { const u = new URL(window.location.href); if (v === 'map') u.searchParams.set('view', 'map'); else u.searchParams.delete('view'); window.history.replaceState(null, '', u); } catch (e) { /* ignore */ }
  };
  const subs = useMemo(() => {
    const m = new Map();
    inCat.forEach((p) => m.set(p.subcategory, (m.get(p.subcategory) || 0) + 1));
    return [...m.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
  }, [inCat]);
  const groups = useMemo(() => {
    const m = new Map();
    shown.forEach((p) => { const k = p.subcategory; if (!m.has(k)) m.set(k, []); m.get(k).push(p); });
    return [...m.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
  }, [shown]);

  const pickCat = (c) => { setCat(c); setSub(''); };

  return (
    <div className="site">
      <PreviewBar />
      <header className="home-hero ex-hero">
        <SkyScene height={200} />
        <TopNav />
        <Mascot pose="kart" size={190} decorative eager className="hero-mascot kart-drive" />
        <div className="wrap hero-inner">
          <span className="hero-eyebrow"><CatIcon name="pin" size={14} color="#fff" width={2.2} />{rows ? `${rows.length} places across the Smokies` : 'Loading the Smokies…'}</span>
          <h1>Explore <em>everything</em> in the Smokies.</h1>
          <p className="hero-lede">Go-karts, mountain coasters, dinner shows, pancakes and more in Pigeon Forge, Gatlinburg and Sevierville, all in one place.</p>
          <form className="hsearch" role="search" onSubmit={(e) => e.preventDefault()}>
            <CatIcon name="pin" size={20} color="#8A8F8B" width={2} />
            <label className="sr-only" htmlFor="xq">Search places</label>
            <input id="xq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mini golf, BBQ, ziplines, Titanic…" autoComplete="off" />
            {q ? <button type="button" className="hs-clear" aria-label="Clear search" onClick={() => setQ('')}>×</button> : null}
            <button type="submit" className="hs-go" aria-label="Search"><Icon name="search" size={20} color="#fff" width={2.4} /></button>
          </form>
          <div className="towns" role="group" aria-label="Town">
            {['', ...TOWNS].map((t) => <button key={t || 'all'} type="button" aria-pressed={town === t} className={town === t ? 'on' : ''} onClick={() => setTown(t)}>{t || 'All towns'}</button>)}
          </div>
        </div>
      </header>

      <div className="fbar">
        <div className="wrap fbar-in" role="group" aria-label="Category">
          <button type="button" aria-pressed={!cat} className={`fpill ${!cat ? 'on' : ''}`} onClick={() => pickCat('')}><CatIcon name="all" size={17} width={2} />All<span className="fcount">{base.length}</span></button>
          {CATS.map(([k, l]) => (
            <button key={k} type="button" aria-pressed={cat === k} className={`fpill ${cat === k ? 'on' : ''}`} onClick={() => pickCat(k)}>
              <CatIcon name={CAT[k].icon} size={17} width={2} />{l}<span className="fcount">{base.filter((p) => p.category === k).length}</span>
            </button>
          ))}
        </div>
      </div>

      <main className="wrap home-main ex-main">
        {error ? <div className="error">{error}</div> : null}
        {cat && subs.length > 1 ? (
          <div className="subchips" role="group" aria-label="Type">
            <button type="button" aria-pressed={!sub} className={!sub ? 'on' : ''} onClick={() => setSub('')}>All types</button>
            {subs.map(([s, n]) => <button key={s} type="button" aria-pressed={sub === s} className={sub === s ? 'on' : ''} onClick={() => setSub(sub === s ? '' : s)}>{s} <span>{n}</span></button>)}
          </div>
        ) : null}

        <div className="vbar">
          <div className="vseg" role="group" aria-label="View">
            <button type="button" aria-pressed={view === 'list'} className={view === 'list' ? 'on' : ''} onClick={() => switchView('list')}><CatIcon name="all" size={16} width={2.2} />List</button>
            <button type="button" aria-pressed={view === 'map'} className={view === 'map' ? 'on' : ''} onClick={() => switchView('map')}><CatIcon name="pin" size={16} width={2.2} />Map</button>
          </div>
          <button type="button" aria-pressed={dealsOnly} className={`fpill dealpill ${dealsOnly ? 'on' : ''}`} onClick={() => { setDealsOnly(!dealsOnly); setSel(null); }}>
            <i className="live-dot" />Deals only<span className="fcount">{(rows || []).filter((p) => p.business_id && live.has(p.business_id)).length}</span>
          </button>
          <span className="vcount">{rows ? (view === 'map' ? `${onMap} of ${shown.length} places on the map` : `${shown.length} places`) : ''}</span>
        </div>

        {view === 'map' && rows !== null ? (
          <div className="mapwrap">
            <SmokiesMap places={shown} deals={deals} selected={sel} onSelect={setSel} height="min(68vh, 640px)" />
            <div className="mlegend" aria-hidden="true">
              {CATS.map(([k, l]) => <span key={k}><i style={{ background: `linear-gradient(135deg, ${CAT[k].a}, ${CAT[k].b})` }} />{l}</span>)}
              <span><i className="lg-deal" />Deal live now</span>
            </div>
            {sel ? (
              <div className="mcard" role="dialog" aria-label={sel.name}>
                <button type="button" className="mcard-x" aria-label="Close" onClick={() => setSel(null)}>×</button>
                <span className="dc-type">{sel.subcategory} · {sel.town}</span>
                <b className="dc-name">{sel.name}</b>
                {sel.address ? <span className="dc-addr">{sel.address}</span> : null}
                {sel.business_id && deals[sel.business_id] ? (
                  <Link href={`/deal/${deals[sel.business_id].id}`} className="mcard-deal">
                    <span className="mcard-badge">{deals[sel.business_id].badge}<small>{deals[sel.business_id].badge_sub}</small></span>
                    <span><b>{deals[sel.business_id].title}</b><small>Tap to claim it free</small></span>
                  </Link>
                ) : null}
                <div className="dc-actions">
                  {sel.slug ? <Link href={`/places/${sel.slug}`}>Details</Link> : null}
                  {sel.website ? <a href={href(sel.website)} target="_blank" rel="noopener noreferrer">Website<Icon name="arrow" size={13} width={2.4} /></a> : null}
                  <a href={maps(sel)} target="_blank" rel="noopener noreferrer">Directions</a>
                </div>
                <ReportLink place={sel} />
              </div>
            ) : null}
          </div>
        ) : null}

        {view === 'list' && rows === null ? <div className="dgrid">{Array.from({ length: 9 }, (_, n) => <div key={n} className="dcard sk" style={{ height: 120 }} />)}</div> : null}

        {view === 'list' && groups.map(([s, list]) => (
          <section key={s} className="dsec">
            <div className={`shead ${SEC_BEAR[s] ? 'has-bear' : ''}`}><div><h2>{s}</h2><p>{list.length} {list.length === 1 ? 'place' : 'places'}{town ? ` in ${town}` : ''}</p></div>{SEC_BEAR[s] ? <Mascot pose={SEC_BEAR[s]} size={s === 'Breakfast' ? 104 : 92} decorative className="sec-bear" /> : null}</div>
            <div className="dgrid">{list.map((p) => <Place key={p.id} p={p} hasDeals={p.business_id && live.has(p.business_id)} />)}</div>
          </section>
        ))}

        {rows !== null && shown.length === 0 ? (
          <div className="empty2"><Mascot pose="sleep" size={110} /><b>Nothing matches that</b><span>Try another word or town.</span>
            <button type="button" className="btn btn-hot btn-sm" onClick={() => { setQ(''); setTown(''); pickCat(''); }}>Show everything</button></div>
        ) : null}

        <PawTrail />
        <Link href="/for-business" className="biz-band">
          <SkyScene height={120} />
          <div className="biz-band-inner">
            <div>
              <div className="eyebrow light">Own one of these places?</div>
              <b>Claim your free listing and post deals.</b>
              <span>Every business here is listed free. Claim yours to post flash deals, add details and see who's visiting.</span>
            </div>
            <span className="btn btn-orange">Claim your listing <Icon name="arrow" color="#fff" size={18} /></span>
          </div>
        </Link>
        <p className="dnote">Listings come from the official tourism sites for Pigeon Forge, Gatlinburg and Sevierville. Spot something out of date? Email support@hollerdeals.com.</p>
      </main>
      <SiteFooter />
      <TabBar active="explore" />
    </div>
  );
}

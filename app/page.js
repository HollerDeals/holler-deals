'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { endsSoon } from '@/lib/util';
import { makeMatcher } from '@/lib/search';
import { Icon, PreviewBar, TabBar } from '@/components/ui';
import { SkyScene } from '@/components/scene';
import { HeroPhone, SiteFooter, TopNav } from '@/components/site';
import { CAT, CatIcon, DealTile, milesBetween, dealSpot, useClaimCounts, useTrackViews, scarcityText, FeatureCard, TileSkeleton, useNow } from '@/components/deals';
import { Mascot, PawTrail } from '@/components/mascot';
import { getFollows } from '@/lib/follows';
import { getPlan } from '@/lib/growth';

const CATS = ['All', 'Attraction', 'Restaurant', 'Show', 'Outdoors', 'Shop'];
const TOWNS = ['Pigeon Forge', 'Gatlinburg', 'Sevierville'];

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// Curated lists on the home page: trip guides and town pages.
const COLLECTIONS = [
  { href: '/guides/rainy-day', title: 'Rainy day', sub: 'Indoor fun when the clouds roll in', icon: 'umbrella', a: '#3B4CCA', b: '#7C5CFF' },
  { href: '/guides/with-kids', title: 'With kids', sub: 'Go-karts, mini golf, water parks', icon: 'kid', a: '#E8590C', b: '#F59F00' },
  { href: '/guides/date-night', title: 'Date night', sub: 'Shows, wineries and dinner', icon: 'moon', a: '#8A2B6B', b: '#E8326A' },
  { href: '/things-to-do/pigeon-forge', title: 'Pigeon Forge', sub: 'Everything on the Parkway', icon: 'pin', a: '#0F766E', b: '#22B8A0' },
  { href: '/things-to-do/gatlinburg', title: 'Gatlinburg', sub: 'Downtown and the mountains', icon: 'pin', a: '#1D4ED8', b: '#38BDF8' },
  { href: '/things-to-do/sevierville', title: 'Sevierville', sub: 'Zips, water parks and more', icon: 'pin', a: '#7C2D12', b: '#EA580C' },
];

// Who's coming: filters that match how families and couples actually plan a Smokies day.
const MOODS = [
  { key: 'kids', label: 'With kids', icon: 'kid' },
  { key: 'date', label: 'Date night', icon: 'moon' },
  { key: 'groups', label: 'Big group', icon: 'group' },
  { key: 'cheap', label: 'Under $20', icon: 'cash' },
];
function fitsMood(d, m) {
  if (m === 'cheap') return (d.deal_price_cents != null && d.deal_price_cents <= 2000) || (d.deal_price_cents == null && /free/i.test(d.badge || ''));
  return (d.good_for || []).includes(m);
}

export default function Home() {
  const [deals, setDeals] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [town, setTown] = useState('');
  const [indoor, setIndoor] = useState(false);
  const [mood, setMood] = useState(''); // kids | date | groups | cheap
  const [here, setHere] = useState(null); // visitor's location, only after they tap "Near me"
  const [locating, setLocating] = useState(false);
  const [locMsg, setLocMsg] = useState('');
  const [hello, setHello] = useState('Hey there');
  const [raining, setRaining] = useState(false);
  const [later, setLater] = useState([]);
  const [follows, setFollows] = useState([]);
  const [planCount, setPlanCount] = useState(0);
  useEffect(() => {
    const load = () => setPlanCount(getPlan().length);
    load();
    window.addEventListener('holler:plan', load);
    return () => window.removeEventListener('holler:plan', load);
  }, []);
  useEffect(() => {
    const load = () => setFollows(getFollows().map((f) => f.id));
    load();
    window.addEventListener('holler:follows', load);
    return () => window.removeEventListener('holler:follows', load);
  }, []); // deals scheduled to start in the next 12 hours
  const rail = useRef(null);
  const listTop = useRef(null);

  // Is it raining in Pigeon Forge right now? (Open-Meteo, free and keyless; nothing about the visitor is sent.)
  useEffect(() => {
    const ctl = new AbortController();
    fetch('https://api.open-meteo.com/v1/forecast?latitude=35.79&longitude=-83.55&current=precipitation,weather_code&timezone=America%2FNew_York', { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((w) => {
        const code = w?.current?.weather_code;
        const wet = (w?.current?.precipitation || 0) > 0.1 || (code >= 51 && code <= 67) || (code >= 80 && code <= 99);
        if (wet) setRaining(true);
      })
      .catch(() => {});
    return () => ctl.abort();
  }, []);

  useEffect(() => {
    setHello(greeting());
    supabase
      .from('deals')
      .select('id,title,badge,badge_sub,regular_price_cents,deal_price_cents,is_indoor,good_for,starts_at,ends_at,coupon_limit,business_id,businesses(name,category,address,photo_path,directory(lat,lng))')
      .eq('status', 'live')
      .gt('ends_at', new Date().toISOString())
      .lte('starts_at', new Date().toISOString())
      .order('ends_at', { ascending: true })
      .then(({ data, error }) => {
        if (error) setError('Deals could not load. Please refresh.');
        setDeals(data || []);
      });
    const nowIso = new Date().toISOString();
    supabase.from('deals').select('id,title,badge,badge_sub,starts_at,businesses(name,category)')
      .eq('status', 'live').gt('starts_at', nowIso).lt('starts_at', new Date(Date.now() + 12 * 3600000).toISOString())
      .order('starts_at').limit(6)
      .then(({ data }) => setLater(data || []));
  }, []);

  const filtered = useMemo(() => {
    const match = makeMatcher(q);
    const list = (deals || []).filter((d) => {
      const b = d.businesses || {};
      if (cat !== 'All' && b.category !== cat) return false;
      if (town && !(b.address || '').toLowerCase().includes(town.toLowerCase())) return false;
      if (indoor && !d.is_indoor) return false;
      if (mood && !fitsMood(d, mood)) return false;
      return match(`${d.title} ${d.badge || ''} ${b.name} ${b.category} ${CAT[b.category]?.label || ''} ${d.is_indoor ? 'indoor' : ''}`);
    });
    if (!here) return list;
    return list
      .map((d) => ({ d, mi: milesBetween(here, dealSpot(d)) }))
      .sort((x, y) => (x.mi ?? 9999) - (y.mi ?? 9999))
      .map(({ d, mi }) => ({ ...d, _miles: mi }));
  }, [deals, q, cat, town, indoor, mood, here]);

  function nearMe() {
    if (here) { setHere(null); setLocMsg(''); return; }
    if (!navigator.geolocation) { setLocMsg('Your browser can’t share location. Try searching a town instead.'); return; }
    setLocating(true); setLocMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => { setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setLocating(false); },
      () => { setLocating(false); setLocMsg('Location is off, so we can’t sort by distance. You can still pick a town.'); },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  }

  const soon = filtered.filter((d) => endsSoon(d.ends_at));
  const fresh = filtered.filter((d) => d.starts_at && Date.now() - new Date(d.starts_at).getTime() < 3 * 3600000).sort((a, b) => new Date(b.starts_at) - new Date(a.starts_at));
  const indoorCount = (deals || []).filter((d) => d.is_indoor).length;
  const now = useNow(soon.length > 0);
  const counts = useClaimCounts((deals || []).map((d) => d.id));
  useTrackViews((deals || []).map((d) => d.id));
  const filtering = q || cat !== 'All' || town || indoor || mood || here;
  const followed = (deals || []).filter((d) => follows.includes(d.business_id));
  const popular = filtered.filter((d) => (counts[d.id]?.today || 0) >= 3).sort((a, b) => counts[b.id].today - counts[a.id].today).slice(0, 4);
  const surprise = () => {
    const pool = filtered.length ? filtered : deals || [];
    if (!pool.length) return;
    window.location.href = `/deal/${pool[Math.floor(Math.random() * pool.length)].id}?surprise=1`;
  };
  const moodCount = (m) => (deals || []).filter((d) => fitsMood(d, m)).length;

  const nudge = (dir) => rail.current?.scrollBy({ left: dir * (rail.current.clientWidth * 0.8), behavior: 'smooth' });
  const clearAll = () => { setQ(''); setCat('All'); setTown(''); setIndoor(false); setMood(''); setHere(null); setLocMsg(''); };
  const submit = (e) => { e.preventDefault(); listTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  return (
    <div className="site">
      <PreviewBar />
      <header className="home-hero">
        <SkyScene bear height={240} />
        <TopNav />
        <div className="wrap hero-inner">
          <HeroPhone />
          <span className="hero-eyebrow"><i className="live-dot" />{deals ? `${deals.length} deals live in the Smokies` : 'Checking what’s live…'}</span>
          <p className="hello-line" suppressHydrationWarning>{hello}, y’all.</p>
          <h1>What are we doing <em>today?</em></h1>
          <p className="hero-lede">Flash deals from attractions, restaurants and shows in Pigeon Forge, Gatlinburg and Sevierville. Claim on your phone, show it at the counter.</p>
          <form className="hsearch" role="search" onSubmit={submit}>
            <CatIcon name="pin" size={20} color="#8A8F8B" width={2} />
            <label className="sr-only" htmlFor="q">Search deals</label>
            <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Go-karts, pancakes, dinner shows…" autoComplete="off" />
            {q ? <button type="button" className="hs-clear" aria-label="Clear search" onClick={() => setQ('')}>×</button> : null}
            <button type="submit" className="hs-go" aria-label="Search"><Icon name="search" size={20} color="#fff" width={2.4} /></button>
          </form>
          <div className="towns" role="group" aria-label="Town">
            {['', ...TOWNS].map((t) => (
              <button key={t || 'all'} type="button" aria-pressed={town === t} className={town === t ? 'on' : ''} onClick={() => setTown(t)}>{t || 'All towns'}</button>
            ))}
          </div>
        </div>
      </header>

      <div className="fbar">
        <div className="wrap fbar-in" role="group" aria-label="Filter deals">
          {CATS.map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} className={`fpill ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>
              <CatIcon name={c === 'All' ? 'all' : CAT[c].icon} size={17} width={2} />{c === 'All' ? 'All' : CAT[c].label}
            </button>
          ))}
          <span className="fsep" aria-hidden="true" />
          <button type="button" aria-pressed={indoor} className={`fpill rain ${indoor ? 'on' : ''}`} onClick={() => setIndoor(!indoor)}>
            <CatIcon name="umbrella" size={17} width={2} />Rainy day
          </button>
          {MOODS.filter((m) => m.key === mood || moodCount(m.key) > 0).map((m) => (
            <button key={m.key} type="button" aria-pressed={mood === m.key} className={`fpill mood ${mood === m.key ? 'on' : ''}`} onClick={() => setMood(mood === m.key ? '' : m.key)}>
              <CatIcon name={m.icon} size={17} width={2} />{m.label}
            </button>
          ))}
          <button type="button" aria-pressed={!!here} className={`fpill near ${here ? 'on' : ''}`} onClick={nearMe} disabled={locating}>
            <CatIcon name="pin" size={17} width={2} />{locating ? 'Finding you…' : 'Near me'}
          </button>
        </div>
      </div>

      <main className="wrap home-main">
        {error ? <div className="error">{error}</div> : null}
        {locMsg ? <div className="loc-msg" role="status">{locMsg}</div> : null}

        {deals === null ? (
          <section>
            <div className="shead"><div><h2 className="sniff">Sniffing out today’s deals…</h2></div></div>
            <div className="tgrid">{[0, 1, 2, 3, 4, 5, 6, 7].map((n) => <TileSkeleton key={n} />)}</div>
          </section>
        ) : null}

        {raining && !indoor && indoorCount > 0 ? (
          <button type="button" className="rain-banner" onClick={() => setIndoor(true)}>
            <span className="rb-icon"><CatIcon name="umbrella" size={22} color="#fff" width={2.2} /></span>
            <span className="rb-text"><b>It’s raining in the Smokies right now.</b> {indoorCount} indoor {indoorCount === 1 ? 'deal is' : 'deals are'} live. Stay dry and keep the day going.</span>
            <span className="rb-go">Show indoor deals →</span>
          </button>
        ) : null}

        {followed.length > 0 && !filtering ? (
          <section>
            <div className="shead"><div><h2><span className="heart-h" aria-hidden="true">♥</span>From places you follow</h2><p>Live now at places you’ve followed on this phone.</p></div></div>
            <div className="tgrid">{followed.slice(0, 4).map((d, n) => <DealTile key={d.id} deal={d} index={n} now={now} />)}</div>
          </section>
        ) : null}

        {fresh.length > 0 && !filtering ? (
          <section>
            <div className="shead">
              <div><h2><i className="live-dot" />Just posted</h2><p>Brand-new deals from businesses with room for you right now.</p></div>
            </div>
            <div className="tgrid fresh-grid">{fresh.slice(0, 4).map((d, n) => <DealTile key={d.id} deal={d} index={n} now={now} fresh />)}</div>
          </section>
        ) : null}

        {popular.length > 0 && !filtering ? (
          <section>
            <div className="shead">
              <div><h2><CatIcon name="bolt" size={20} width={2.4} color="#E8326A" />Popular today</h2><p>What visitors are claiming most right now.</p></div>
            </div>
            <div className="tgrid">{popular.map((d, n) => <DealTile key={d.id} deal={d} index={n} now={now} hot={`${counts[d.id].today} claimed today`} />)}</div>
          </section>
        ) : null}

        {later.length > 0 && !filtering ? (
          <section>
            <div className="shead"><div><h2><CatIcon name="bolt" size={20} width={2.4} color="#3B4CCA" />Coming up later</h2><p>Scheduled by local businesses. Come back when they start.</p></div></div>
            <div className="later-row">
              {later.map((d) => (
                <Link key={d.id} href={`/deal/${d.id}`} className="later-card">
                  <span className="later-time">{new Date(d.starts_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
                  <span className="later-badge">{d.badge}<small>{d.badge_sub}</small></span>
                  <span className="later-text"><b>{d.title}</b><small>{d.businesses?.name}</small></span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {soon.length > 0 && (
          <section>
            <div className="shead">
              <div><h2><i className="live-dot" />Ending soon</h2><p>Gone in hours. Grab one before the clock runs out.</p></div>
              {soon.length > 1 ? (
                <div className="rail-nav">
                  <button type="button" aria-label="Previous" onClick={() => nudge(-1)}><CatIcon name="left" size={18} width={2.2} /></button>
                  <button type="button" aria-label="Next" onClick={() => nudge(1)}><CatIcon name="right" size={18} width={2.2} /></button>
                </div>
              ) : null}
            </div>
            <div className="rail" ref={rail}>
              {soon.map((d) => <FeatureCard key={d.id} deal={d} now={now} />)}
            </div>
          </section>
        )}

        {deals !== null && filtered.length > 0 && (
          <section ref={listTop} className="anchor">
            <div className="shead">
              <div>
                <h2>{filtering ? 'Your picks' : 'All deals'}</h2>
                <p>{filtered.length} {filtered.length === 1 ? 'deal' : 'deals'}{town ? ` in ${town}` : ' across the Smokies'}{indoor ? ', all indoors' : ''}{here ? ', nearest first' : ''}</p>
              </div>
              <div className="shead-actions">
                {filtered.length > 1 ? <button type="button" className="linkbtn surprise" onClick={surprise}><CatIcon name="star" size={16} width={2.2} />Surprise me</button> : null}
                {filtering ? <button type="button" className="linkbtn" onClick={clearAll}>Clear filters</button> : <Link href="/explore?view=map" className="linkbtn maplink"><CatIcon name="pin" size={16} width={2.2} />See them on the map</Link>}
              </div>
            </div>
            <div className="tgrid">{filtered.map((d, n) => <DealTile key={d.id} deal={d} index={n} now={now} miles={here ? (d._miles ?? null) : null} hot={scarcityText(d, counts[d.id])} />)}</div>
          </section>
        )}

        {deals !== null && filtered.length === 0 && (
          <div className="empty2">
            <Mascot pose="sleep" size={110} />
            <b>Nothing matches that yet</b>
            <span>New deals drop all day. Try another search or town.</span>
            <button type="button" className="btn btn-orange btn-sm" onClick={clearAll}>Show all deals</button>
          </div>
        )}

        {!filtering ? (
          <section>
            <div className="shead"><div><h2>Plan your day</h2><p>Hand-picked lists of places, with live deals on top.</p></div></div>
            <div className="collections">
              {COLLECTIONS.map((c) => (
                <Link key={c.href} href={c.href} className="coll" style={{ '--a': c.a, '--b': c.b }}>
                  <span className="coll-icon"><CatIcon name={c.icon} size={26} width={2} color="#fff" /></span>
                  <b>{c.title}</b>
                  <small>{c.sub}</small>
                  <span className="coll-go" aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section className="how2">
          <div className="shead has-bear"><div><h2>How Holler works</h2><p>No account, no app, no paper coupons.</p></div><Mascot pose="phone" size={130} decorative className="sec-bear how-bear" /></div>
          <ol className="how2-grid">
            {[
              ['search', 'Find a deal', 'Browse what’s live near you. New deals drop all day.'],
              ['tag', 'Claim it free', 'One tap saves the coupon to this phone.'],
              ['check', 'Show it at the counter', 'Staff check your code in seconds. You pay the deal price.'],
            ].map(([icon, title, text], n) => (
              <li key={title}>
                <span className="how2-n">0{n + 1}</span>
                <span className="how2-i"><Icon name={icon} size={22} color="#fff" width={2.2} /></span>
                <b>{title}</b>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="stat-band" aria-label="Holler at a glance">
          {[
            ['300+', 'places to explore', 'across the Smokies'],
            ['3', 'mountain towns', 'Pigeon Forge, Gatlinburg, Sevierville'],
            ['0', 'apps to download', 'it all works in your browser'],
            ['1', 'tap to claim', 'show your phone at the counter'],
          ].map(([n, label, sub]) => (
            <div key={label}><b>{n}</b><span>{label}</span><small>{sub}</small></div>
          ))}
        </section>

        <PawTrail />
        <Link href="/for-business" className="biz-band">
          <SkyScene height={120} />
          <div className="biz-band-inner">
            <div>
              <div className="eyebrow light">For local businesses</div>
              <b>Slow afternoon? Fill it in minutes.</b>
              <span>Post a flash deal and visitors already in town see it right away. Founding members pay no Holler fees.</span>
            </div>
            <Mascot pose="cheer" size={150} decorative className="band-bear" />
            <span className="btn btn-orange">See how it works <Icon name="arrow" color="#fff" size={18} /></span>
          </div>
        </Link>
      </main>
      <SiteFooter />
      {planCount ? <Link href="/plan" className="plan-pill">Our plan <b>{planCount}</b></Link> : null}
      <TabBar active="deals" />
    </div>
  );
}

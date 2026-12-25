'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { money, timeLeft, endsSoon } from '@/lib/util';
import { photoUrl } from '@/lib/photos';

// One look per category: a gradient and a line drawing.
export const CAT = {
  Attraction: { label: 'Attractions', a: '#FF7A3D', b: '#E0245E', icon: 'wheel' },
  Restaurant: { label: 'Food', a: '#FFB020', b: '#E8590C', icon: 'food' },
  Show: { label: 'Shows', a: '#8B5CF6', b: '#D9338A', icon: 'star' },
  Outdoors: { label: 'Outdoors', a: '#14B8A6', b: '#2563EB', icon: 'peaks' },
  Shop: { label: 'Shops', a: '#F472B6', b: '#9333EA', icon: 'bag' },
};
const FALLBACK = { label: 'Deals', a: '#FF7A3D', b: '#E0245E', icon: 'wheel' };
export const catOf = (deal) => CAT[deal?.businesses?.category || deal?.category] || FALLBACK;

export function CatIcon({ name, size = 24, color = 'currentColor', width = 1.8 }) {
  const p = {
    all: <><rect x="3.5" y="3.5" width="7" height="7" rx="2" /><rect x="13.5" y="3.5" width="7" height="7" rx="2" /><rect x="3.5" y="13.5" width="7" height="7" rx="2" /><rect x="13.5" y="13.5" width="7" height="7" rx="2" /></>,
    wheel: <><circle cx="12" cy="10" r="7" /><circle cx="12" cy="10" r="1.6" /><path d="M12 3v14M5 10h14M7 5l10 10M17 5L7 15M8.5 21L12 11.6 15.5 21M7 21h10" /></>,
    food: <><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10" /><path d="M17 21V3c-2.2 1.2-3.5 3.8-3.5 7.5 0 1.6.9 2.5 3.5 2.5" /></>,
    star: <><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z" /></>,
    peaks: <><path d="M2 20l6.5-11 4 6.5 2.5-4L22 20z" /><path d="M6.6 12.3l1.9 1.6 1.7-1.5" /></>,
    bag: <><path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z" /><path d="M9 10V6.5a3 3 0 0 1 6 0V10" /></>,
    umbrella: <><path d="M3 12a9 9 0 0 1 18 0z" /><path d="M12 12v6.5a2 2 0 0 1-4 0M12 3v0" /></>,
    pin: <><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
    bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    left: <path d="M15 6l-6 6 6 6" />,
    right: <path d="M9 6l6 6-6 6" />,
    kid: <><circle cx="12" cy="6" r="2.6" /><path d="M7.5 21l1.2-6.2M16.5 21l-1.2-6.2M6 11.5c2-1.6 4-2.4 6-2.4s4 .8 6 2.4M9 15h6" /></>,
    moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
    group: <><circle cx="8" cy="8" r="2.6" /><circle cx="16" cy="8" r="2.6" /><path d="M3 19c.6-3.2 2.6-5 5-5s4.4 1.8 5 5M11 19c.6-3.2 2.6-5 5-5s4.4 1.8 5 5" /></>,
    cash: <><rect x="2.5" y="6" width="19" height="12" rx="2.5" /><circle cx="12" cy="12" r="2.6" /><path d="M6 9.5v5M18 9.5v5" /></>,
  }[name];
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p}</svg>;
}

// Ticks every second while a deal is within its last hours.
export function useNow(active = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

export function clock(endsAt, now) {
  const s = Math.max(0, Math.floor((new Date(endsAt).getTime() - now) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${h}:${pad(m)}:${pad(sec)}`;
}

export function Art({ deal, big = false, children }) {
  const c = catOf(deal);
  const photo = photoUrl(deal?.businesses?.photo_path);
  return (
    <div className={`art ${big ? 'art-big' : ''} ${photo ? 'has-photo' : ''}`} style={{ '--a': c.a, '--b': c.b }}>
      {photo ? <img className="art-photo" src={photo} alt="" loading="lazy" decoding="async" /> : null}
      <svg className="art-ridge" viewBox="0 0 400 80" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 50 C50 28 90 44 140 30 S230 16 280 36 S360 26 400 32 L400 80 L0 80Z" fill="rgba(255,255,255,.12)" />
        <path d="M0 64 C60 50 110 62 170 54 S270 48 320 60 S380 56 400 58 L400 80 L0 80Z" fill="rgba(0,0,0,.10)" />
        <path d="M0 80 L0 66 L0 64 L4 55 L8 64 L5 68 L9 55 L12 68 L11 65 L16 55 L22 65 L18 63 L22 54 L26 63 L25 67 L30 51 L36 67 L32 66 L36 52 L40 66 L39 66 L45 57 L50 66 L48 65 L53 55 L58 65 L54 65 L59 49 L65 65 L61 67 L67 54 L73 67 L71 66 L76 53 L81 66 L78 67 L82 56 L85 67 L82 64 L86 49 L89 64 L87 68 L92 57 L97 68 L93 66 L98 56 L102 66 L99 64 L103 48 L108 64 L106 62 L111 53 L117 62 L113 63 L118 49 L124 63 L120 62 L124 50 L128 62 L126 66 L132 49 L138 66 L136 68 L140 57 L144 68 L142 66 L147 48 L151 66 L150 65 L154 55 L158 65 L155 64 L159 46 L164 64 L160 67 L163 57 L167 67 L165 68 L169 59 L173 68 L171 62 L175 54 L179 62 L176 62 L181 53 L186 62 L183 63 L187 45 L191 63 L189 68 L195 56 L200 68 L197 62 L201 50 L205 62 L203 67 L207 50 L211 67 L209 63 L212 53 L216 63 L213 63 L217 46 L221 63 L218 68 L224 54 L229 68 L226 67 L232 52 L237 67 L235 63 L240 54 L245 63 L243 64 L249 47 L255 64 L252 67 L258 52 L263 67 L260 64 L265 49 L271 64 L269 68 L275 59 L281 68 L280 67 L285 59 L290 67 L286 62 L292 48 L298 62 L293 66 L298 53 L303 66 L302 68 L306 60 L310 68 L306 67 L312 58 L318 67 L316 67 L321 54 L327 67 L323 67 L328 56 L333 67 L331 62 L336 49 L341 62 L337 67 L342 54 L347 67 L344 67 L348 55 L352 67 L350 67 L353 51 L357 67 L354 67 L359 55 L364 67 L360 68 L364 55 L369 68 L365 67 L369 53 L373 67 L371 67 L375 50 L380 67 L376 64 L382 54 L387 64 L385 63 L390 47 L395 63 L393 65 L397 55 L401 65 L399 66 L403 49 L408 66 L400 66 L400 80Z" fill="rgba(0,0,0,.13)" />
      </svg>
      {photo ? null : <span className="art-icon"><CatIcon name={c.icon} size={big ? 168 : 112} color="#fff" width={1.3} /></span>}
      {children}
    </div>
  );
}

function Offer({ deal }) {
  return (
    <span className="offer">
      <b>{deal.badge}</b>
      {deal.badge_sub ? <small>{deal.badge_sub}</small> : null}
    </span>
  );
}

function Price({ deal }) {
  if (deal.deal_price_cents === null || deal.deal_price_cents === undefined) return <span className="t-price"><b className="t-free">Free</b></span>;
  const was = deal.regular_price_cents && deal.regular_price_cents !== deal.deal_price_cents;
  return (
    <span className="t-price">
      <b>{money(deal.deal_price_cents)}</b>
      {was ? <s>{money(deal.regular_price_cents)}</s> : null}
    </span>
  );
}

function postedAgo(ts, now = Date.now()) {
  const m = Math.max(0, Math.round((now - new Date(ts).getTime()) / 60000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return `${h} hr${h > 1 ? 's' : ''} ago`;
}

export function DealTile({ deal, index = 0, now, fresh = false, miles = null, hot = null }) {
  const soon = endsSoon(deal.ends_at);
  const c = catOf(deal);
  return (
    <Link href={`/deal/${deal.id}`} className="tile" style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}>
      <Art deal={deal}>
        <div className="art-top">
          {fresh ? <span className="glass fresh"><i className="live-dot" />New · {postedAgo(deal.starts_at, now || Date.now())}</span> : soon ? <span className="glass hot"><i className="live-dot" />{clock(deal.ends_at, now)}</span> : <span className="glass">{c.label}</span>}
          {deal.is_indoor ? <span className="glass icon-only" title="Indoor"><CatIcon name="umbrella" size={13} width={2.2} /><span className="sr-only">Indoor</span></span> : null}
        </div>
        <Offer deal={deal} />
      </Art>
      <div className="tile-body">
        <span className="t-biz">{deal.businesses?.name}{miles !== null ? <span className="t-dist"> · {miles < 0.1 ? 'right here' : `${miles < 10 ? miles.toFixed(1) : Math.round(miles)} mi`}</span> : null}</span>
        <span className="t-title">{deal.title}</span>
        <span className="t-foot">
          <Price deal={deal} />
          {hot ? <span className={`t-hot ${hot.startsWith('Only') || hot === 'All claimed' ? 'low' : ''}`}>{hot}</span> : soon ? null : <span className="t-when">{timeLeft(deal.ends_at).replace('Ends in ', '')}</span>}
        </span>
      </div>
    </Link>
  );
}

export function FeatureCard({ deal, now }) {
  const c = catOf(deal);
  return (
    <Link href={`/deal/${deal.id}`} className="fcard">
      <Art deal={deal} big>
        <div className="art-top">
          <span className="glass hot"><i className="live-dot" />Ends in {clock(deal.ends_at, now)}</span>
          {deal.is_indoor ? <span className="glass"><CatIcon name="umbrella" size={12} width={2.2} />Indoor</span> : null}
        </div>
        <Offer deal={deal} />
      </Art>
      <div className="fcard-body">
        <div>
          <span className="t-biz">{deal.businesses?.name} · {c.label}</span>
          <span className="f-title">{deal.title}</span>
        </div>
        <span className="t-foot">
          <Price deal={deal} />
          <span className="f-cta">Claim <CatIcon name="arrow" size={16} color="#fff" width={2.4} /></span>
        </span>
      </div>
    </Link>
  );
}

export function TileSkeleton() {
  return (
    <div className="tile tile-sk" aria-hidden="true">
      <div className="art sk" />
      <div className="tile-body">
        <div className="sk" style={{ width: '50%', height: 10 }} />
        <div className="sk" style={{ width: '90%', height: 14 }} />
        <div className="sk" style={{ width: '35%', height: 14 }} />
      </div>
    </div>
  );
}

// A grid of deal tiles with ticking countdowns, for pages rendered on the server.
export function LiveTiles({ deals }) {
  const now = useNow(true);
  useTrackViews(deals.map((d) => d.id));
  return <div className="tgrid">{deals.map((d, n) => <DealTile key={d.id} deal={d} index={n} now={now} />)}</div>;
}

// Miles between two points (as the crow flies).
export function milesBetween(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return null;
  const R = 3958.8;
  const toR = (x) => (x * Math.PI) / 180;
  const dLat = toR(b.lat - a.lat);
  const dLng = toR(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function dealSpot(d) {
  const dir = d.businesses?.directory;
  const row = Array.isArray(dir) ? dir.find((x) => x.lat != null) : dir;
  return row && row.lat != null ? { lat: Number(row.lat), lng: Number(row.lng) } : null;
}

// Live coupon counts for a set of deals: { [id]: { claimed, today } }. Empty until the counts function exists.
export function useClaimCounts(ids) {
  const [counts, setCounts] = useState({});
  const key = (ids || []).slice().sort().join(',');
  useEffect(() => {
    if (!key) return;
    let alive = true;
    import('@/lib/supabase').then(({ supabase }) => supabase.rpc('deal_claim_counts', { p_ids: key.split(',') }))
      .then(({ data, error }) => {
        if (!alive || error || !data) return;
        setCounts(Object.fromEntries(data.map((r) => [r.deal_id, { claimed: Number(r.claimed), today: Number(r.claimed_today) }])));
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [key]);
  return counts;
}

// Counts each deal once per visitor per day as seen (impression) or opened, so owners can see their results.
// Keeps a small list in the browser so reloads and repeat visits the same day don't count twice.
export function useTrackViews(ids, kind = 'impression') {
  const key = (ids || []).slice().sort().join(',');
  useEffect(() => {
    if (!key) return;
    const t = setTimeout(() => {
      const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
      const store = `holler_seen_${kind}`;
      let seen = {};
      try { seen = JSON.parse(localStorage.getItem(store) || '{}'); } catch {}
      if (seen.day !== today) seen = { day: today, ids: [] };
      const fresh = key.split(',').filter((id) => !seen.ids.includes(id));
      if (!fresh.length) return;
      import('@/lib/supabase').then(({ supabase }) => supabase.rpc('record_deal_views', { p_ids: fresh.slice(0, 60), p_kind: kind }))
        .then(({ error }) => {
          if (error) return;
          seen.ids = [...seen.ids, ...fresh].slice(-300);
          try { localStorage.setItem(store, JSON.stringify(seen)); } catch {}
        })
        .catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [key, kind]);
}

export function scarcityText(deal, count) {
  if (!count || !deal.coupon_limit) return null;
  const left = deal.coupon_limit - count.claimed;
  if (left <= 0) return 'All claimed';
  if (left <= Math.max(3, Math.ceil(deal.coupon_limit * 0.3))) return `Only ${left} left`;
  if (count.today >= 3) return `${count.today} claimed today`;
  return null;
}

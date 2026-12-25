'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { money } from '@/lib/util';
import { BizShell, Loading, useAccount } from '@/components/biz';
import { Badge } from '@/components/ui';

const TYPES = [
  ['pct', '% off'],
  ['dollar', '$ off'],
  ['bogo', '2 for 1'],
  ['free', 'Something free'],
];
const DURATIONS = [[1, '1 hour'], [2, '2 hours'], [3, '3 hours'], [6, '6 hours'], [0, 'Rest of today']];

// Starter ideas for a business's first deal, by category. Tapping one fills the form.
const IDEAS = {
  Attraction: [
    { title: '40% off for the next 2 hours', type: 'pct', amount: '40', hours: 2, limit: '25' },
    { title: 'Kids ride free with a paying adult', type: 'free', freeWhat: 'Kids ride', hours: 3, limit: '20', goodFor: ['kids'] },
    { title: '$15 off a family 4-pack', type: 'dollar', amount: '15', hours: 6, limit: '15', goodFor: ['kids', 'groups'] },
  ],
  Restaurant: [
    { title: '20% off your check, 2 to 4 pm', type: 'pct', amount: '20', hours: 2, limit: '30' },
    { title: 'Free kids meal with an adult entrée', type: 'free', freeWhat: 'Kids meal', hours: 3, limit: '25', goodFor: ['kids'] },
    { title: 'Free dessert for two tonight', type: 'free', freeWhat: 'Dessert', hours: 0, limit: '20', goodFor: ['date'] },
  ],
  Show: [
    { title: '$10 off tickets for tonight’s show', type: 'dollar', amount: '10', hours: 0, limit: '30' },
    { title: '2 for 1 seats, tonight only', type: 'bogo', hours: 0, limit: '20', goodFor: ['date'] },
    { title: '25% off groups of 6 or more', type: 'pct', amount: '25', hours: 6, limit: '10', goodFor: ['groups'] },
  ],
  Outdoors: [
    { title: '30% off the next tour', type: 'pct', amount: '30', hours: 3, limit: '12' },
    { title: '$20 off for groups of 4+', type: 'dollar', amount: '20', hours: 6, limit: '10', goodFor: ['groups'] },
  ],
  Shop: [
    { title: '20% off everything for the next hour', type: 'pct', amount: '20', hours: 1, limit: '40' },
    { title: 'Free sample box with any $25 purchase', type: 'free', freeWhat: 'Sample box', hours: 3, limit: '25' },
  ],
};

// Turns a deal they posted before back into form values, so "Run it again" is one tap.
function fromPast(x) {
  const badge = x.badge || '';
  const base = { title: x.title, fine: x.fine_print || '', regular: x.regular_price_cents ? String(x.regular_price_cents / 100) : '', limit: String(x.coupon_limit || 25), indoor: !!x.is_indoor, goodFor: x.good_for || [] };
  if (/%$/.test(badge)) return { ...base, type: 'pct', amount: badge.replace('%', '') };
  if (/^\$/.test(badge)) return { ...base, type: 'dollar', amount: badge.replace('$', '') };
  if (/2 for 1/i.test(badge)) return { ...base, type: 'bogo' };
  if (/free/i.test(badge)) return { ...base, type: 'free', freeWhat: (x.badge_sub || '').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) };
  return base;
}

// The next whole hour (or now, with step 0) as a datetime-local value in the owner's time zone.
function nextHour(step = 1) {
  const d = new Date();
  if (step) { d.setHours(d.getHours() + step, 0, 0, 0); }
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const REPEATS = [['once', 'Just once'], ['daily', 'Every day for a week'], ['weekdays', 'Weekdays for 2 weeks'], ['weekends', 'Weekends for a month']];

// Start times for a repeating deal: the same time of day on the chosen days (at most 10 copies).
function repeatStarts(first, mode) {
  if (mode === 'once') return [first];
  const out = [first];
  const span = mode === 'daily' ? 7 : mode === 'weekdays' ? 14 : 31;
  for (let i = 1; i < span && out.length < 10; i += 1) {
    const d = new Date(first); d.setDate(first.getDate() + i);
    const day = d.getDay();
    if (mode === 'daily' || (mode === 'weekdays' && day > 0 && day < 6) || (mode === 'weekends' && (day === 0 || day === 6))) out.push(d);
  }
  return out;
}

function buildDeal(f) {
  const regular = Math.round(parseFloat(f.regular || '0') * 100) || null;
  const amount = parseFloat(f.amount || '0') || 0;
  let badge = '', sub = '', price = null;
  if (f.type === 'pct') { badge = `${amount}%`; sub = 'OFF'; price = regular ? Math.round(regular * (100 - amount) / 100) : null; }
  if (f.type === 'dollar') { badge = `$${amount}`; sub = 'OFF'; price = regular ? Math.max(0, regular - Math.round(amount * 100)) : null; }
  if (f.type === 'bogo') { badge = '2 for 1'; sub = 'DEAL'; price = regular; }
  if (f.type === 'free') { badge = 'FREE'; sub = (f.freeWhat || '').toUpperCase().slice(0, 12); price = null; }
  return { badge, sub, regular, price };
}

export default function NewDeal() {
  const acct = useAccount();
  const router = useRouter();
  const [trusted, setTrusted] = useState(false);
  useEffect(() => { supabase.rpc('my_business_trusted').then(({ data }) => setTrusted(Boolean(data))); }, []);
  const [f, setF] = useState({ title: '', fine: '', type: 'pct', amount: '30', regular: '', freeWhat: '', hours: 3, limit: '25', indoor: false, alert: false, goodFor: [], start: 'now', startAt: '', repeat: 'once' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const [past, setPast] = useState([]);
  const [picked, setPicked] = useState('');
  const bizId = acct.business?.id;
  useEffect(() => {
    if (!bizId) return;
    supabase.from('deals').select('id,title,status,badge,badge_sub,regular_price_cents,coupon_limit,is_indoor,good_for,fine_print,created_at')
      .eq('business_id', bizId).order('created_at', { ascending: false }).limit(30)
      .then(({ data }) => {
        const seen = new Set();
        const list = (data || []).filter((x) => x.status !== 'rejected').filter((x) => { const k = x.title.trim().toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 6);
        setPast(list);
        const from = new URLSearchParams(window.location.search).get('from');
        const hit = from && (data || []).find((x) => x.id === from);
        if (hit) { setF((cur) => ({ ...cur, ...fromPast(hit) })); setPicked(hit.id); }
      });
  }, [bizId]);
  const applyIdea = (idea, key) => { setF((cur) => ({ ...cur, fine: '', regular: '', freeWhat: '', goodFor: [], ...idea })); setPicked(key); };

  if (acct.loading) return <BizShell><Loading /></BizShell>;
  const d = buildDeal(f);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const now = new Date();
    let start = now;
    if (f.start === 'later') {
      start = f.startAt ? new Date(f.startAt) : null;
      if (!start || Number.isNaN(start.getTime()) || start <= now) { setBusy(false); setError('Pick a start time later than now.'); return; }
      if (start - now > 14 * 86400000) { setBusy(false); setError('Deals can be scheduled up to 2 weeks ahead.'); return; }
    }
    const span = (st) => {
      let en = new Date(st.getTime() + f.hours * 3600000);
      if (f.hours === 0) { en = new Date(st); en.setHours(23, 59, 0, 0); }
      return en;
    };
    const starts = repeatStarts(start, f.repeat);
    const series = starts.length > 1 ? (crypto.randomUUID ? crypto.randomUUID() : null) : null;
    const base = {
      business_id: acct.business.id,
      title: f.title.trim(),
      fine_print: f.fine.trim() || null,
      badge: d.badge,
      badge_sub: d.sub || null,
      regular_price_cents: d.regular,
      deal_price_cents: d.price,
      is_indoor: f.indoor,
      good_for: f.goodFor,
      coupon_limit: parseInt(f.limit, 10) || 25,
      text_alert: f.alert,
      status: 'pending_review',
      series_id: series,
    };
    const { error } = await supabase.from('deals').insert(starts.map((st) => ({ ...base, starts_at: st.toISOString(), ends_at: span(st).toISOString() })));
    setBusy(false);
    if (error) { setError(error.message); return; }
    router.replace('/business?posted=1');
  }

  return (
    <BizShell business={acct.business}>
      <div>
        <Link href="/business" style={{ fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>← Dashboard</Link>
        <h1 style={{ marginTop: 8 }}>New flash deal</h1>
        <p className="sub">{trusted ? 'You’re a trusted business, so your deal goes live the moment you post it.' : 'Holler gives new deals a quick check, then visitors see yours right away. After 3 approved deals, yours go live instantly.'}</p>
      </div>
      <div className="grid2">
        <form className="card form" onSubmit={submit} style={{ flex: '3 1 420px' }}>
          {past.length || IDEAS[acct.business?.category] ? (
            <div className="quick-start">
              <div className="qs-label">{past.length ? 'Run one again' : 'Start from an idea'}</div>
              <div className="qs-chips">
                {past.length
                  ? past.map((x) => <button type="button" key={x.id} className={`qs-chip ${picked === x.id ? 'on' : ''}`} onClick={() => { setF((cur) => ({ ...cur, ...fromPast(x) })); setPicked(x.id); }}><b>{x.badge}</b>{x.title}</button>)
                  : IDEAS[acct.business.category].map((idea, i) => <button type="button" key={i} className={`qs-chip ${picked === `i${i}` ? 'on' : ''}`} onClick={() => applyIdea(idea, `i${i}`)}>{idea.title}</button>)}
              </div>
              <small>Tap one to fill the form, then change anything you like.</small>
            </div>
          ) : null}
          <label className="field">Deal headline<input required maxLength={60} value={f.title} onChange={set('title')} placeholder="e.g. 40% off unlimited laps" /></label>
          <div className="field">Deal type
            <div className="seg">{TYPES.map(([k, l]) => <button type="button" key={k} className={f.type === k ? 'on' : ''} onClick={() => setF({ ...f, type: k })}>{l}</button>)}</div>
          </div>
          <div className="fields">
            {(f.type === 'pct' || f.type === 'dollar') && (
              <label className="field">{f.type === 'pct' ? 'Percent off' : 'Dollars off'}<input inputMode="decimal" required value={f.amount} onChange={set('amount')} /></label>
            )}
            {f.type === 'free' && <label className="field">What’s free?<input required maxLength={12} value={f.freeWhat} onChange={set('freeWhat')} placeholder="Kids meal" /></label>}
            {f.type !== 'free' && <label className="field">Regular price ($)<input inputMode="decimal" value={f.regular} onChange={set('regular')} placeholder="45.00" /></label>}
            <label className="field">Coupon limit<input inputMode="numeric" required value={f.limit} onChange={set('limit')} /></label>
          </div>
          <div className="field">When it starts
            <div className="seg">
              <button type="button" className={f.start === 'now' ? 'on' : ''} onClick={() => setF({ ...f, start: 'now' })}>Right away</button>
              <button type="button" className={f.start === 'later' ? 'on' : ''} onClick={() => setF({ ...f, start: 'later', startAt: f.startAt || nextHour() })}>Schedule it</button>
            </div>
            {f.start === 'later' ? <input type="datetime-local" value={f.startAt} min={nextHour(0)} onChange={set('startAt')} aria-label="Start time" style={{ marginTop: 8 }} /> : null}
            {f.start === 'later' ? <small>Post it now while you’re thinking of it. Visitors see it at the start time.</small> : null}
          </div>
          <div className="field">Repeat
            <div className="seg seg-wrap">{REPEATS.map(([k, l]) => <button type="button" key={k} className={f.repeat === k ? 'on' : ''} onClick={() => setF({ ...f, repeat: k })}>{l}</button>)}</div>
            {f.repeat !== 'once' ? <small>Posts {repeatStarts(new Date(f.start === 'later' && f.startAt ? f.startAt : Date.now()), f.repeat).length} copies at the same time of day. You can stop the rest any time from your dashboard.</small> : null}
          </div>
          <div className="field">How long it runs
            <div className="seg">{DURATIONS.map(([h, l]) => <button type="button" key={h} className={f.hours === h ? 'on' : ''} onClick={() => setF({ ...f, hours: h })}>{l}</button>)}</div>
          </div>
          <label className="field">Fine print<textarea value={f.fine} onChange={set('fine')} placeholder="e.g. One per person. Not valid with other offers." /></label>
          <div className="field">Good for <small style={{ fontWeight: 500 }}>(optional, helps the right visitors find it)</small>
            <div className="seg seg-multi">
              {[['kids', 'Kids'], ['date', 'Date night'], ['groups', 'Big groups']].map(([k, l]) => {
                const on = f.goodFor.includes(k);
                return <button type="button" key={k} aria-pressed={on} className={on ? 'on' : ''} onClick={() => setF({ ...f, goodFor: on ? f.goodFor.filter((x) => x !== k) : [...f.goodFor, k] })}>{on ? '✓ ' : ''}{l}</button>;
              })}
            </div>
          </div>
          <label className="check"><input type="checkbox" checked={f.indoor} onChange={set('indoor')} /><span><b>Indoor activity</b>Tagged Indoor so visitors can find rainy-day options</span></label>
          <label className="check"><input type="checkbox" checked={f.alert} onChange={set('alert')} /><span><b>Text nearby visitors</b>Coming soon. We’ll send the alert by hand during the preview.</span></label>
          {error ? <div className="error">{error}</div> : null}
          <button className="btn btn-green" disabled={busy}>{busy ? 'Sending…' : f.repeat !== 'once' ? 'Schedule repeating deal' : f.start === 'later' ? 'Schedule deal' : trusted ? 'Post it live now' : 'Submit deal'}</button>
        </form>
        <aside style={{ flex: '2 1 300px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h2 style={{ fontSize: 15 }}>What visitors see</h2>
            <div className="deal">
              <Badge deal={{ badge: d.badge || '—', badge_sub: d.sub, category: acct.business?.category }} />
              <div className="deal-mid">
                <div className="biz">{acct.business?.name}</div>
                <div className="deal-title">{f.title || 'Your headline here'}</div>
                <div className="meta urgent">{f.start === 'later' && f.startAt ? `Starts ${new Date(f.startAt).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })} · ` : ''}{f.hours ? `Runs ${f.hours}h` : 'Until tonight'} · {f.limit || 0} available</div>
              </div>
              {d.price !== null ? <div className="price">{d.regular ? <span className="was">{money(d.regular)}</span> : null}<span className="now">{money(d.price)}</span></div> : null}
            </div>
          </div>
        </aside>
      </div>
    </BizShell>
  );
}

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
  const [f, setF] = useState({ title: '', fine: '', type: 'pct', amount: '30', regular: '', freeWhat: '', hours: 3, limit: '25', indoor: false, alert: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  if (acct.loading) return <BizShell><Loading /></BizShell>;
  const d = buildDeal(f);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const now = new Date();
    let ends = new Date(now.getTime() + f.hours * 3600000);
    if (f.hours === 0) { ends = new Date(now); ends.setHours(23, 59, 0, 0); }
    const { error } = await supabase.from('deals').insert({
      business_id: acct.business.id,
      title: f.title.trim(),
      fine_print: f.fine.trim() || null,
      badge: d.badge,
      badge_sub: d.sub || null,
      regular_price_cents: d.regular,
      deal_price_cents: d.price,
      is_indoor: f.indoor,
      starts_at: now.toISOString(),
      ends_at: ends.toISOString(),
      coupon_limit: parseInt(f.limit, 10) || 25,
      text_alert: f.alert,
      status: 'pending_review',
    });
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
          <div className="field">How long it runs
            <div className="seg">{DURATIONS.map(([h, l]) => <button type="button" key={h} className={f.hours === h ? 'on' : ''} onClick={() => setF({ ...f, hours: h })}>{l}</button>)}</div>
          </div>
          <label className="field">Fine print<textarea value={f.fine} onChange={set('fine')} placeholder="e.g. One per person. Not valid with other offers." /></label>
          <label className="check"><input type="checkbox" checked={f.indoor} onChange={set('indoor')} /><span><b>Indoor activity</b>Tagged Indoor so visitors can find rainy-day options</span></label>
          <label className="check"><input type="checkbox" checked={f.alert} onChange={set('alert')} /><span><b>Text nearby visitors</b>Coming soon. We’ll send the alert by hand during the preview.</span></label>
          {error ? <div className="error">{error}</div> : null}
          <button className="btn btn-green" disabled={busy}>{busy ? 'Sending…' : 'Submit deal'}</button>
        </form>
        <aside style={{ flex: '2 1 300px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h2 style={{ fontSize: 15 }}>What visitors see</h2>
            <div className="deal">
              <Badge deal={{ badge: d.badge || '—', badge_sub: d.sub, category: acct.business?.category }} />
              <div className="deal-mid">
                <div className="biz">{acct.business?.name}</div>
                <div className="deal-title">{f.title || 'Your headline here'}</div>
                <div className="meta urgent">{f.hours ? `Ends in ${f.hours}h` : 'Ends tonight'} · {f.limit || 0} available</div>
              </div>
              {d.price !== null ? <div className="price">{d.regular ? <span className="was">{money(d.regular)}</span> : null}<span className="now">{money(d.price)}</span></div> : null}
            </div>
          </div>
        </aside>
      </div>
    </BizShell>
  );
}

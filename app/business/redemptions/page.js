'use client';
// The redemption log: every coupon redeemed at this business, who redeemed it, and when.
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { money } from '@/lib/util';
import { BizShell, Loading, useAccount } from '@/components/biz';
import { Icon } from '@/components/ui';
import { Mascot } from '@/components/mascot';

const RANGES = [[1, 'Today'], [7, '7 days'], [30, '30 days'], [90, '90 days']];
const HUES = [
  ['#FF9B4A', '#E8326A'], ['#8B5CF6', '#D9338A'], ['#22B8CF', '#3B5BDB'], ['#34C77B', '#1F9A5B'],
  ['#F59F00', '#E8590C'], ['#E64980', '#AE3EC9'], ['#4C6EF5', '#15AABF'],
];

const dayKey = (d) => d.toLocaleDateString('en-CA');
const timeOf = (ts) => new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
function dayLabel(d) {
  const today = new Date();
  const yest = new Date(); yest.setDate(today.getDate() - 1);
  if (dayKey(d) === dayKey(today)) return 'Today';
  if (dayKey(d) === dayKey(yest)) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
}
function startOfToday() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }

export default function Redemptions() {
  const acct = useAccount();
  const [days, setDays] = useState(7);
  const [rows, setRows] = useState(null);
  const [who, setWho] = useState('all');
  useEffect(() => { const w = new URLSearchParams(window.location.search).get('who'); if (w) setWho(w); }, []);

  useEffect(() => {
    if (acct.loading || !acct.business) return;
    setRows(null);
    supabase.rpc('my_redemptions', { p_days: days === 1 ? 2 : days }).then(({ data }) => {
      const list = (data || []).filter((r) => days !== 1 || new Date(r.redeemed_at) >= startOfToday());
      setRows(list);
    });
  }, [acct.loading, acct.business, days]);

  const me = acct.user?.id;
  const people = useMemo(() => {
    const map = new Map();
    (rows || []).forEach((r) => {
      const id = r.who_id || 'unknown';
      const p = map.get(id) || { id, name: r.who_id && r.who_id === me ? 'You' : r.who_name, kind: r.who_kind, active: r.who_active, count: 0, cents: 0 };
      p.count += 1;
      p.cents += r.deal_price_cents || 0;
      map.set(id, p);
    });
    return [...map.values()].sort((a, b) => b.count - a.count).map((p, i) => ({ ...p, hue: HUES[i % HUES.length] }));
  }, [rows, me]);
  const hueOf = useMemo(() => Object.fromEntries(people.map((p) => [p.id, p.hue])), [people]);
  const nameOf = (r) => (r.who_id && r.who_id === me ? 'You' : r.who_name);

  const shown = useMemo(() => (rows || []).filter((r) => who === 'all' || (r.who_id || 'unknown') === who), [rows, who]);
  const groups = useMemo(() => {
    const out = [];
    shown.forEach((r) => {
      const d = new Date(r.redeemed_at);
      const k = dayKey(d);
      let g = out[out.length - 1];
      if (!g || g.key !== k) { g = { key: k, label: dayLabel(d), items: [] }; out.push(g); }
      g.items.push(r);
    });
    return out;
  }, [shown]);

  if (acct.loading) return <BizShell><Loading /></BizShell>;

  const total = shown.length;
  const spend = shown.reduce((s, r) => s + (r.deal_price_cents || 0), 0);
  const saved = shown.reduce((s, r) => s + (r.regular_price_cents && r.deal_price_cents !== null ? Math.max(0, r.regular_price_cents - r.deal_price_cents) : 0), 0);
  const top = people[0];
  const maxCount = Math.max(1, ...people.map((p) => p.count));
  const rangeName = RANGES.find(([d]) => d === days)?.[1].toLowerCase();

  function downloadCsv() {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [['Redeemed at', 'Code', 'Deal', 'Deal price', 'Redeemed by', 'Claimed at'].map(esc).join(',')];
    shown.forEach((r) => lines.push([
      new Date(r.redeemed_at).toLocaleString('en-US'), r.code, r.title,
      r.deal_price_cents !== null ? (r.deal_price_cents / 100).toFixed(2) : '', nameOf(r), new Date(r.claimed_at).toLocaleString('en-US'),
    ].map(esc).join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `holler-redemptions-${dayKey(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <BizShell business={acct.business}>
      <div className="rlog">
        <div className="rlog-head">
          <div>
            <h1>Redemptions</h1>
            <p className="sub">Every coupon redeemed at your counter, who redeemed it and when.</p>
          </div>
          <div className="rlog-tools">
            <div className="seg" role="tablist" aria-label="Time range">
              {RANGES.map(([d, label]) => (
                <button key={d} role="tab" aria-selected={days === d} className={days === d ? 'on' : ''} onClick={() => setDays(d)}>{label}</button>
              ))}
            </div>
            <button className="btn btn-ghost btn-sm" onClick={downloadCsv} disabled={!shown.length}>Download CSV</button>
          </div>
        </div>

        {rows === null ? <div className="card"><Loading /></div> : (
          <>
            <div className="rlog-kpis">
              <div className="rk rk-hero">
                <small>Coupons redeemed</small>
                <b>{total}</b>
                <span>{who === 'all' ? `in the last ${rangeName === 'today' ? 'day' : rangeName}` : `by ${people.find((p) => p.id === who)?.name || 'this person'}`}</span>
              </div>
              <div className="rk">
                <small>Visitors spent at deal price</small>
                <b>{money(spend) || '$0'}</b>
                <span>{saved ? `They saved ${money(saved)}` : 'Free deals don’t count here'}</span>
              </div>
              <div className="rk">
                <small>Most redemptions</small>
                {top ? (
                  <>
                    <b className="rk-name"><span className="av" style={{ background: `linear-gradient(135deg, ${top.hue[0]}, ${top.hue[1]})` }}>{top.name.slice(0, 1)}</span>{top.name}</b>
                    <span>{top.count} {top.count === 1 ? 'coupon' : 'coupons'}</span>
                  </>
                ) : <><b>—</b><span>No redemptions yet</span></>}
              </div>
            </div>

            {rows.length === 0 ? (
              <div className="card rlog-empty">
                <Mascot pose="sleep" size={130} />
                <b>Nothing redeemed {days === 1 ? 'yet today' : `in the last ${rangeName}`}</b>
                <span>When you or your staff redeem a coupon, it shows up here with who did it.</span>
                <div className="rlog-empty-actions">
                  <Link href="/business/redeem" className="btn btn-green btn-sm">Redeem a coupon</Link>
                  <Link href="/business/staff" className="btn btn-ghost btn-sm">Set up staff PINs</Link>
                </div>
              </div>
            ) : (
              <div className="rlog-grid">
                <section className="card rlog-people">
                  <h2>By person</h2>
                  <button className={`rp ${who === 'all' ? 'on' : ''}`} onClick={() => setWho('all')}>
                    <span className="av av-all"><Icon name="users" size={16} color="#fff" width={2.2} /></span>
                    <span className="rp-name">Everyone</span>
                    <span className="rp-n">{rows.length}</span>
                  </button>
                  {people.map((p) => (
                    <button key={p.id} className={`rp ${who === p.id ? 'on' : ''}`} onClick={() => setWho(who === p.id ? 'all' : p.id)}>
                      <span className="av" style={{ background: `linear-gradient(135deg, ${p.hue[0]}, ${p.hue[1]})` }}>{p.name.slice(0, 1)}</span>
                      <span className="rp-name">
                        {p.name}
                        <small>{p.kind === 'staff' ? (p.active ? 'Staff' : 'Staff · removed') : p.kind === 'admin' ? 'Holler' : 'Owner'}</small>
                      </span>
                      <span className="rp-n">{p.count}</span>
                      <span className="rp-bar" aria-hidden="true"><i style={{ width: `${(p.count / maxCount) * 100}%`, background: `linear-gradient(90deg, ${p.hue[0]}, ${p.hue[1]})` }} /></span>
                    </button>
                  ))}
                </section>

                <section className="card rlog-feed" aria-label="Redemption history">
                  {groups.map((g) => (
                    <div key={g.key} className="rday">
                      <div className="rday-head"><b>{g.label}</b><span>{g.items.length} redeemed</span></div>
                      <ol>
                        {g.items.map((r) => {
                          const hue = hueOf[r.who_id || 'unknown'] || HUES[0];
                          return (
                            <li key={r.claim_id}>
                              <time dateTime={r.redeemed_at}>{timeOf(r.redeemed_at)}</time>
                              <span className="rdot" style={{ background: `linear-gradient(135deg, ${hue[0]}, ${hue[1]})` }}>{nameOf(r).slice(0, 1)}</span>
                              <div className="rtext">
                                <b>{nameOf(r)} <span>redeemed</span> <code>{r.code}</code></b>
                                <small>{r.title}</small>
                              </div>
                              <span className="rprice">{r.deal_price_cents !== null ? money(r.deal_price_cents) : 'Free'}</span>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  ))}
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </BizShell>
  );
}

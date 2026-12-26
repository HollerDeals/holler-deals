'use client';
// Results report for one business: how many visitors saw, opened, claimed and redeemed each deal,
// estimated sales and the hours Holler brings people in. Owners see their own; admins open it per business.
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { money } from '@/lib/util';
import { Mascot } from '@/components/mascot';

const ymd = (d) => d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const fmtDay = (s) => new Date(`${s}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function ranges(joined) {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastEnd = new Date(now.getFullYear(), now.getMonth(), 0);
  const d30 = new Date(now); d30.setDate(now.getDate() - 29);
  return [
    { key: 'month', label: now.toLocaleDateString('en-US', { month: 'long' }), from: ymd(first), to: ymd(now) },
    { key: 'last', label: lastStart.toLocaleDateString('en-US', { month: 'long' }), from: ymd(lastStart), to: ymd(lastEnd) },
    { key: '30', label: 'Last 30 days', from: ymd(d30), to: ymd(now) },
    { key: 'all', label: 'Since joining', from: ymd(joined ? new Date(joined) : d30), to: ymd(now) },
  ];
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const hourLabel = (h) => `${h % 12 || 12}${h < 12 ? 'a' : 'p'}`;

export function ResultsReport({ business }) {
  const opts = useMemo(() => ranges(business?.created_at), [business?.created_at]);
  const [key, setKey] = useState('30');
  const range = opts.find((o) => o.key === key);
  const [rows, setRows] = useState(null);
  const [hours, setHours] = useState([]);
  const [brk, setBrk] = useState([]);
  const [fb, setFb] = useState([]);
  const [pageViews, setPageViews] = useState(null);
  useEffect(() => {
    if (!business?.id) return;
    supabase.from('directory').select('slug').eq('business_id', business.id).then(async ({ data }) => {
      const slugs = (data || []).map((x) => x.slug).filter(Boolean);
      if (!slugs.length) { setPageViews(null); return; }
      const counts = await Promise.all(slugs.map((sl) => supabase.rpc('place_views', { p_slug: sl, p_days: 30 }).then(({ data: n }) => Number(n) || 0)));
      setPageViews(counts.reduce((a, b) => a + b, 0));
    });
  }, [business?.id]);
  const [err, setErr] = useState(null);

  useEffect(() => {
    if (!business?.id) return;
    let alive = true;
    setRows(null); setErr(null);
    const args = { p_business_id: business.id, p_from: range.from, p_to: range.to };
    supabase.rpc('business_breakdown', args).then(({ data }) => { if (alive) setBrk(data || []); });
    supabase.rpc('business_feedback', args).then(({ data }) => { if (alive) setFb(data || []); });
    Promise.all([supabase.rpc('business_results', args), supabase.rpc('business_redeem_hours', args)]).then(([r, h]) => {
      if (!alive) return;
      if (r.error) { setErr(r.error.message); setRows([]); return; }
      setRows((r.data || []).map((x) => ({ ...x, impressions: +x.impressions, opens: +x.opens, claims: +x.claims, redeemed: +x.redeemed, sales_cents: +x.sales_cents })));
      setHours((h.data || []).map((x) => ({ hour: x.hour, n: +x.redeemed })));
    });
    return () => { alive = false; };
  }, [business?.id, range.from, range.to]);

  const t = useMemo(() => (rows || []).reduce((a, r) => ({
    impressions: a.impressions + r.impressions, opens: a.opens + r.opens, claims: a.claims + r.claims,
    redeemed: a.redeemed + r.redeemed, sales: a.sales + r.sales_cents,
    saved: a.saved + (r.regular_price_cents && r.deal_price_cents != null ? (r.regular_price_cents - r.deal_price_cents) * r.redeemed : 0),
  }), { impressions: 0, opens: 0, claims: 0, redeemed: 0, sales: 0, saved: 0 }), [rows]);

  const best = hours.reduce((m, h) => (!m || h.n > m.n ? h : m), null);
  const topDeal = (rows || []).filter((r) => r.redeemed).sort((a, b) => b.redeemed - a.redeemed)[0];
  const funnel = [
    { label: 'Saw your deals', n: t.impressions, hint: 'Visitors who had your deal on their screen' },
    { label: 'Opened a deal', n: t.opens, hint: 'Tapped in to read the details' },
    { label: 'Claimed a coupon', n: t.claims, hint: 'Saved a code to their phone' },
    { label: 'Came in and redeemed', n: t.redeemed, hint: 'Your staff entered the code' },
  ];
  const top = Math.max(1, ...funnel.map((f) => f.n));
  // Plain-language coaching from their own numbers. Thresholds are rules of thumb, not promises.
  const tips = [];
  if (rows && rows.length === 0) tips.push(['Post your first deal for your slowest hour.', 'Deals take about 30 seconds to post, and visitors in town see them right away.']);
  if (t.impressions >= 50 && t.opens / t.impressions < 0.08) tips.push(['Lead with a number.', 'Few visitors tapped in after seeing your deal. Headlines like “40% off laps” or “$10 off tonight” tend to get more taps than general offers.']);
  if (t.opens >= 20 && t.claims / t.opens < 0.15) tips.push(['Make it easier to say yes.', 'Visitors read your deal but didn’t claim. Try a slightly bigger discount, or trim conditions from the fine print.']);
  if (t.claims >= 10 && t.redeemed / t.claims < 0.4) tips.push(['Shorter deals bring people in sooner.', 'Many claims weren’t redeemed. A 1 to 2 hour deal gives visitors a reason to come now, and staff PINs make redeeming quick at the counter.']);
  if (best && t.redeemed >= 5) tips.push([`Your Holler crowd likes ${hourLabel(best.hour)}.`, `Post about 30 minutes before the hours you want to fill. Visitors need a little time to drive over.`]);
  if (t.redeemed >= 5 && t.redeemed / Math.max(1, t.claims) >= 0.6) tips.push(['Your deals are working.', 'Most visitors who claim come in. You could post more often, or raise the coupon limit on your best deal.']);
  const hourSpan = [];
  for (let h = 8; h <= 22; h += 1) hourSpan.push({ hour: h, n: hours.find((x) => x.hour === h)?.n || 0 });
  const hourMax = Math.max(1, ...hourSpan.map((h) => h.n));

  return (
    <div className="results-report">
      <div className="rr-bar no-print">
        <div className="filter-pills" role="tablist">
          {opts.map((o) => <button key={o.key} role="tab" aria-selected={key === o.key} className={key === o.key ? 'on' : ''} onClick={() => setKey(o.key)}>{o.label}</button>)}
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>Print or save as PDF</button>
      </div>

      <header className="rr-head">
        <div>
          <div className="eyebrow">Holler results · {fmtDay(range.from)} to {fmtDay(range.to)}</div>
          <h2>{business?.name}</h2>
        </div>
        <span className="rr-brand">hollerdeals.com</span>
      </header>

      {rows === null ? <div className="skeleton-block" /> : err ? <p className="sub">Results aren’t available yet: {err}</p> : (
        <>
          <div className="rr-hero">
            <div className="rr-big">
              <span>Customers Holler brought in</span>
              <b>{t.redeemed}</b>
              <small>{t.claims ? `${Math.round((t.redeemed / t.claims) * 100)}% of coupons claimed were redeemed` : 'No coupons claimed in this period'}</small>
            </div>
            <div className="rr-big">
              <span>Estimated sales from Holler</span>
              <b>{money(t.sales) || '$0'}</b>
              <small>Deal price × coupons redeemed. Add-ons and repeat visits are extra.</small>
            </div>
            <div className="rr-big">
              <span>Busiest Holler hour</span>
              <b>{best ? hourLabel(best.hour) : '—'}</b>
              <small>{best ? `${best.n} redeemed starting at ${hourLabel(best.hour)}` : 'Shows once coupons are redeemed'}</small>
            </div>
          </div>

          <section className="rr-section">
            <h3>From seeing your deal to walking in</h3>
            <div className="rr-funnel">
              {funnel.map((f, i) => (
                <div className="rf-row" key={f.label}>
                  <div className="rf-label"><b>{f.label}</b><small>{f.hint}</small></div>
                  <div className="rf-track"><div className="rf-fill" style={{ width: `${Math.max(f.n ? 3 : 0, (f.n / top) * 100)}%`, opacity: 1 - i * 0.16 }} /></div>
                  <div className="rf-n">{f.n.toLocaleString()}</div>
                </div>
              ))}
            </div>
            {t.impressions === 0 ? <p className="rr-note">Views started counting on December 25, 2026, so earlier deals show claims and redemptions only.</p> : null}
          </section>

          <section className="rr-section">
            <h3>When Holler visitors come in</h3>
            {hours.length === 0 ? <p className="rr-note">Once coupons are redeemed, this shows which hours Holler fills.</p> : (
              <div className="rr-hours" role="img" aria-label={`Redemptions by hour; busiest ${best ? hourLabel(best.hour) : ''}`}>
                {hourSpan.map((h) => (
                  <div className="rh-col" key={h.hour} title={`${hourLabel(h.hour)}: ${h.n} redeemed`}>
                    <div className="rh-area"><span className="rh-n">{h.n || ''}</span><div className="rh-bar" style={{ height: `calc((100% - 18px) * ${(h.n / hourMax).toFixed(3)})` }} /></div>
                    <span className="rh-l">{h.hour % 2 === 0 ? hourLabel(h.hour) : ''}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {brk.length ? (
            <div className="rr-split">
              <section className="rr-section">
                <h3>Best days</h3>
                <div className="rr-days">
                  {DAYS.map((name, i) => {
                    const n = Number(brk.find((x) => x.kind === 'dow' && Number(x.key) === i)?.redeemed || 0);
                    const top = Math.max(1, ...brk.filter((x) => x.kind === 'dow').map((x) => Number(x.redeemed)));
                    return (
                      <div key={name} className="rd-row">
                        <span>{name}</span>
                        <div className="rf-track"><div className="rf-fill" style={{ width: `${(n / top) * 100}%` }} /></div>
                        <b>{n}</b>
                      </div>
                    );
                  })}
                </div>
              </section>
              <section className="rr-section">
                <h3>Where visitors found you</h3>
                {pageViews !== null ? (
                  <div className="rr-source">
                    <span><b>Your Holler place page</b><small>Visitors who looked you up, last 30 days</small></span>
                    <span className="rs-n"><b>{pageViews}</b> views</span>
                  </div>
                ) : null}
                {['holler', 'partner'].map((k) => {
                  const row = brk.find((x) => x.kind === 'source' && x.key === k);
                  return (
                    <div key={k} className="rr-source">
                      <span><b>{k === 'holler' ? 'Holler website' : 'Holler travel partners'}</b><small>{k === 'holler' ? 'Searching or browsing hollerdeals.com' : 'Scanned a Holler code from one of our travel partners'}</small></span>
                      <span className="rs-n"><b>{Number(row?.claims || 0)}</b> claimed · {Number(row?.redeemed || 0)} redeemed</span>
                    </div>
                  );
                })}
              </section>
            </div>
          ) : null}

          <section className="rr-section">
            <h3>Deal by deal</h3>
            {rows.length === 0 ? <p className="rr-note">No deals ran in this period.</p> : (
              <div className="table-wrap">
                <table className="admin-table rr-table">
                  <thead><tr><th>Deal</th><th className="num">Saw</th><th className="num">Opened</th><th className="num">Claimed</th><th className="num">Redeemed</th><th className="num">Est. sales</th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.deal_id}>
                        <td><b>{r.title}</b><small className="rr-when">{fmtDay(ymd(new Date(r.starts_at)))}{r.deal_price_cents != null ? ` · ${money(r.deal_price_cents)}` : ''}</small></td>
                        <td className="num">{r.impressions.toLocaleString()}</td><td className="num">{r.opens.toLocaleString()}</td><td className="num">{r.claims.toLocaleString()}</td>
                        <td className="num"><b>{r.redeemed}</b></td><td className="num">{money(r.sales_cents) || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {fb.length ? (
            <section className="rr-section">
              <h3>What visitors said</h3>
              <p className="rr-fb-sum"><b>{Math.round((fb.filter((x) => x.liked).length / fb.length) * 100)}%</b> loved their visit ({fb.length} {fb.length === 1 ? 'answer' : 'answers'} after redeeming)</p>
              <ul className="rr-notes">
                {fb.filter((x) => x.note).slice(0, 6).map((x, i) => <li key={i}><span>{x.liked ? '👍' : '👎'}</span>“{x.note}”<small>{x.deal_title}</small></li>)}
              </ul>
            </section>
          ) : null}

          {tips.length ? (
            <section className="rr-section rr-tips">
              <h3>The bear’s tips for you</h3>
              <ul>{tips.slice(0, 3).map(([a, b]) => <li key={a}><b>{a}</b> {b}</li>)}</ul>
            </section>
          ) : null}

          {t.redeemed > 0 ? (
            <section className="rr-section rr-takeaway">
              <Mascot pose="cheer" size={64} decorative />
              <p>
                {topDeal ? <>Your strongest deal was <b>“{topDeal.title}”</b> with {topDeal.redeemed} redeemed. </> : null}
                {best ? <>Holler visitors came in most around <b>{hourLabel(best.hour)}</b>. </> : null}
                {t.saved > 0 ? <>Visitors saved {money(t.saved)} with your deals, and that’s the kind of thing they remember and tell friends about.</> : null}
              </p>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

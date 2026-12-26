'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { money, timeLeft, formatTime } from '@/lib/util';
import { BizShell, Loading, useAccount } from '@/components/biz';
import { Icon } from '@/components/ui';
import { SlowNow } from '@/components/slow-now';
import { SetupChecklist } from '@/components/setup-checklist';
import { ShareKit } from '@/components/share-kit';

const STATUS_LABEL = { scheduled: 'Scheduled', live: 'Live', pending_review: 'In review', draft: 'Draft', ended: 'Ended', rejected: 'Needs changes' };

export default function Dashboard() {
  const acct = useAccount();
  const [data, setData] = useState(null);
  const [sharing, setSharing] = useState(null);

  const load = useCallback(async () => {
    if (!acct.business) return;
    const since = new Date(Date.now() - 7 * 86400000).toISOString();
    const ymd = (d) => d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
    const [{ data: deals }, { data: claims }, { data: stats }, { data: results }] = await Promise.all([
      supabase.from('deals').select('*').eq('business_id', acct.business.id).order('created_at', { ascending: false }),
      supabase.from('claims').select('code,created_at,redeemed_at,deal_id,deals!inner(title,deal_price_cents,business_id)').eq('deals.business_id', acct.business.id).gte('created_at', since).order('created_at', { ascending: false }),
      supabase.rpc('my_stats', { p_days: 7 }),
      supabase.rpc('business_results', { p_business_id: acct.business.id, p_from: ymd(new Date(Date.now() - 6 * 86400000)), p_to: ymd(new Date()) }),
    ]);
    const seen = (results || []).reduce((n, r) => n + Number(r.impressions || 0), 0);
    setData({ deals: deals || [], claims: claims || [], stats: stats || [], seen });
  }, [acct.business]);

  useEffect(() => { load(); }, [load]);

  async function stopSeries(seriesId) {
    await supabase.rpc('stop_series', { p_series: seriesId });
    load();
  }

  async function endDeal(id) {
    await supabase.from('deals').update({ status: 'ended' }).eq('id', id);
    load();
  }

  if (acct.loading || !data) return <BizShell business={acct.business}><Loading /></BizShell>;

  const redeemed = data.claims.filter((c) => c.redeemed_at);
  const sales = redeemed.reduce((s, c) => s + (c.deals?.deal_price_cents || 0), 0);
  const liveDeals = data.deals.filter((d) => d.status === 'live' && new Date(d.ends_at) > new Date());
  const max = Math.max(1, ...data.stats.map((s) => Number(s.redeemed)));
  const claimCount = (id) => data.claims.filter((c) => c.deal_id === id).length;
  // A repeating deal shows once: the next upcoming copy stands in for the rest.
  const nowMs = Date.now();
  const nextOf = {};
  data.deals.forEach((x) => { if (x.series_id && new Date(x.starts_at) > nowMs && x.status !== 'ended') { const cur = nextOf[x.series_id]; if (!cur || new Date(x.starts_at) < new Date(cur.starts_at)) nextOf[x.series_id] = x; } });
  const moreOf = (sid) => data.deals.filter((x) => x.series_id === sid && new Date(x.starts_at) > nowMs && x.status !== 'ended').length - 1;
  const shown = data.deals.filter((x) => !(x.series_id && new Date(x.starts_at) > nowMs && x.status !== 'ended' && nextOf[x.series_id]?.id !== x.id));

  return (
    <BizShell business={acct.business}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 14, color: 'var(--muted)' }}>Last 7 days</div>
          <h1 style={{ marginTop: 4 }}>{acct.business.name}</h1>
        </div>
        <Link href="/business/deals/new" className="btn btn-orange btn-sm" style={{ height: 48 }}><Icon name="plus" color="#fff" width={2.4} size={18} />Post a flash deal</Link>
      </div>

      {!acct.mfaOn ? (
        <Link href="/business/security" className="sec-nudge">
          <Icon name="shield" size={20} />
          <span><b>Protect your account.</b> Turn on two-step sign-in so nobody can get in with just your password.</span>
          <span className="sec-nudge-go">Set up →</span>
        </Link>
      ) : null}

      <PostedBanner deals={data.deals} onShare={setSharing} />
      {sharing ? <ShareKit deal={sharing} businessName={acct.business.name} onClose={() => setSharing(null)} /> : null}
      <SetupChecklist business={acct.business} deals={data.deals} totalClaims={data.claims.length} mfaOn={acct.mfaOn} />
      <SlowNow business={acct.business} deals={data.deals} claimCount={claimCount} onPosted={load} />

      <div className="kpis">
        <div className="kpi"><span className="kpi-icon" style={{ background: '#FDE6EE' }}><Icon name="bolt" size={18} color="#D81F5C" /></span><span>Live deals</span><b>{liveDeals.length}</b></div>
        <Link href="/business/results" className="kpi kpi-link"><span className="kpi-icon" style={{ background: '#FFF1E4' }}><Icon name="search" size={18} color="#C2410C" /></span><span>Visitors who saw your deals</span><b>{data.seen.toLocaleString()}</b><small className="kpi-sub">See your full results →</small></Link>
        <div className="kpi"><span className="kpi-icon" style={{ background: '#EFE7FD' }}><Icon name="tag" size={18} color="#6D28D9" /></span><span>Coupons claimed</span><b>{data.claims.length}</b></div>
        <div className="kpi"><span className="kpi-icon" style={{ background: '#E6EEF0' }}><Icon name="check" size={18} color="#2F6F7E" width={2.6} /></span><span>Redeemed at counter</span><b>{redeemed.length}</b></div>
        <div className="kpi hero-kpi"><span className="kpi-icon" style={{ background: 'rgba(255,255,255,.12)' }}><Icon name="dollar" size={18} color="#F59E6B" /></span><span>Sales via Holler</span><b>{money(sales) || '$0'}</b></div>
      </div>

      <div className="grid2">
        <section className="card" style={{ flex: '2 1 420px' }}>
          <h2>Coupons redeemed per day</h2>
          <div className="bars" role="img" aria-label={`Redeemed per day: ${data.stats.map((s) => `${new Date(s.day + 'T12:00').toLocaleDateString('en-US', { weekday: 'short' })} ${s.redeemed}`).join(', ')}`}>
            {data.stats.map((s) => (
              <div className="bar-col" key={s.day} title={`${s.redeemed} redeemed, ${s.claimed} claimed`}>
                <span className="bar-val">{Number(s.redeemed) || ''}</span>
                <div className="bar" style={{ height: `${(Number(s.redeemed) / max) * 150}px` }} />
              </div>
            ))}
          </div>
          <div className="bar-days">
            {data.stats.map((s) => <div key={s.day}>{new Date(s.day + 'T12:00').toLocaleDateString('en-US', { weekday: 'short' })}</div>)}
          </div>
        </section>
        <section className="card" style={{ flex: '1 1 280px', background: 'var(--peach)', border: 0 }}>
          <h2>Quick actions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link href="/business/redeem" className="btn btn-green btn-sm" style={{ height: 48 }}><Icon name="scan" color="#fff" size={18} />Redeem a coupon</Link>
            <Link href="/business/deals/new" className="btn btn-ghost btn-sm" style={{ height: 48 }}>Post a flash deal</Link>
            <Link href="/business/results" className="btn btn-ghost btn-sm" style={{ height: 48 }}><Icon name="check" size={18} />Your results</Link>
            <Link href="/business/staff" className="btn btn-ghost btn-sm" style={{ height: 48 }}><Icon name="users" size={18} />Staff PINs</Link>
            <Link href="/business/invite" className="btn btn-ghost btn-sm" style={{ height: 48 }}><Icon name="users" size={18} />Invite a business</Link>
            <Link href="/business/counter-card" className="btn btn-ghost btn-sm" style={{ height: 48 }}><Icon name="scan" size={18} />Print a counter card</Link>
          </div>
          <p style={{ fontSize: 13, color: '#3F4943', lineHeight: 1.45, marginBottom: 0 }}>Give each employee a PIN so they can redeem coupons without your login.</p>
        </section>
      </div>

      <section className="card">
        <h2>Your deals</h2>
        {data.deals.length === 0 ? (
          <div className="empty" style={{ padding: 20 }}><b>No deals yet</b><Link href="/business/deals/new">Post your first flash deal</Link></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Deal</th><th>Status</th><th>Ends</th><th style={{ textAlign: 'right' }}>Claimed</th><th /></tr></thead>
              <tbody>
                {shown.map((d) => {
                  const expired = new Date(d.ends_at) < new Date();
                  const later = new Date(d.starts_at) > new Date();
                  const status = d.status === 'live' && expired ? 'ended' : d.status === 'live' && later ? 'scheduled' : d.status;
                  return (
                    <tr key={d.id}>
                      <td><b>{d.title}</b>{d.series_id ? <span className="repeat-tag">Repeats{nextOf[d.series_id]?.id === d.id && moreOf(d.series_id) > 0 ? ` · ${moreOf(d.series_id)} more scheduled` : ''}</span> : null}{d.review_note ? <div style={{ fontSize: 12, color: '#9A3412' }}>{d.review_note}</div> : null}</td>
                      <td><span className={`status s-${status}`}>{STATUS_LABEL[status]}</span></td>
                      <td style={{ color: 'var(--muted)' }}>{later ? `Starts ${formatTime(d.starts_at)}` : expired ? formatTime(d.ends_at) : timeLeft(d.ends_at)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{claimCount(d.id)} / {d.coupon_limit}</td>
                      <td style={{ textAlign: 'right' }}>
                        {(d.status === 'live' || d.status === 'pending_review') && !expired ? (
                          <>
                            {d.status === 'live' && !later ? <button className="btn btn-orange btn-sm" onClick={() => setSharing(d)}>Share</button> : null}
                            <button className="btn btn-ghost btn-sm" onClick={() => endDeal(d.id)}>End</button>
                            {d.series_id && data.deals.some((x) => x.series_id === d.series_id && x.id !== d.id && new Date(x.starts_at) > new Date() && x.status !== 'ended') ? <button className="btn btn-ghost btn-sm" onClick={() => stopSeries(d.series_id)}>Stop repeating</button> : null}
                          </>
                        ) : status === 'ended' || status === 'rejected' ? (
                          <Link className="btn btn-ghost btn-sm" href={`/business/deals/new?from=${d.id}`}>{status === 'rejected' ? 'Fix and resend' : 'Run again'}</Link>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Recent redemptions</h2>
        {redeemed.length === 0 ? <p className="sub" style={{ margin: 0 }}>None yet this week.</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>When</th><th>Code</th><th>Deal</th><th style={{ textAlign: 'right' }}>Paid</th></tr></thead>
              <tbody>
                {redeemed.slice(0, 10).map((c) => (
                  <tr key={c.code}><td style={{ color: 'var(--muted)' }}>{formatTime(c.redeemed_at)}</td><td style={{ fontWeight: 700, letterSpacing: 1 }}>{c.code}</td><td>{c.deals?.title}</td><td style={{ textAlign: 'right', fontWeight: 600 }}>{money(c.deals?.deal_price_cents)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </BizShell>
  );
}

// After posting from the deal form: say plainly whether the deal is live or waiting for a quick check.
function PostedBanner({ deals, onShare }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('posted') === '1') {
      setShow(true);
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);
  if (!show || !deals?.length) return null;
  const latest = [...deals].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
  const live = latest.status === 'live';
  const later = new Date(latest.starts_at) > new Date();
  const when = new Date(latest.starts_at).toLocaleString('en-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' });
  if (later) {
    return (
      <div className="posted-banner live" role="status">
        <Icon name="clock" size={20} width={2.4} />
        <div><b>Deal scheduled.</b> “{latest.title}” goes live {when}{live ? '.' : ', after Holler’s quick check.'}</div>
        <button type="button" onClick={() => setShow(false)} aria-label="Dismiss">×</button>
      </div>
    );
  }
  return (
    <div className={`posted-banner ${live ? 'live' : 'review'}`} role="status">
      <Icon name={live ? 'check' : 'clock'} size={20} width={2.4} />
      <div><b>{live ? 'Your deal is live.' : 'Deal sent.'}</b> {live ? `Visitors in town can see “${latest.title}” right now.` : `Holler gives “${latest.title}” a quick check, usually within minutes, then it goes live.`}</div>
      {live ? <button type="button" className="btn btn-orange btn-sm pb-share" onClick={() => onShare(latest)}>Share it</button> : null}
      <button type="button" onClick={() => setShow(false)} aria-label="Dismiss">×</button>
    </div>
  );
}

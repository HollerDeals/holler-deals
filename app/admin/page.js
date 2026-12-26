'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { formatTime, money } from '@/lib/util';
import { AdminPage, Empty, useToast } from '@/components/admin';
import { Icon } from '@/components/ui';
import { enrich, STAGES } from '@/lib/pipeline';

export default function AdminOverview() {
  return <AdminPage title="Holler overview" sub={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}>{() => <Overview />}</AdminPage>;
}

function Overview() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [notes, setNotes] = useState({});

  const load = useCallback(async () => {
    const [pending, businesses, deals, stats, partners, recent, balances, look, pipe, reports, claims] = await Promise.all([
      supabase.from('deals').select('*, businesses(name,category)').eq('status', 'pending_review').order('created_at'),
      supabase.from('businesses').select('id,status'),
      supabase.from('deals').select('id,status,ends_at'),
      supabase.rpc('admin_daily_stats', { p_days: 30 }),
      supabase.from('cabin_partners').select('id,is_active'),
      supabase.from('claims').select('code,created_at,redeemed_at,deals(title,deal_price_cents,businesses(name))').order('created_at', { ascending: false }).limit(8),
      supabase.rpc('credit_balances'),
      supabase.from('deals').select('id,title,created_at,businesses(name)').eq('auto_approved', true).is('admin_checked_at', null).order('created_at', { ascending: false }).limit(5),
      supabase.rpc('admin_pipeline'),
      supabase.from('directory_reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      supabase.from('directory_claims').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    ]);
    setData({
      pending: pending.data || [], businesses: businesses.data || [], deals: deals.data || [], stats: stats.data || [],
      partners: partners.data || [], recent: recent.data || [], balances: balances.data || [],
      look: look.data || [], pipe: (pipe.data || []).map(enrich), reports: reports.count || 0, claims: claims.count || 0,
    });
  }, []);
  useEffect(() => { load(); }, [load]);

  async function approveSeries(d) {
    const rest = data.pending.filter((x) => x.series_id && x.series_id === d.series_id);
    for (const x of rest) {
      const { error } = await supabase.rpc('review_deal', { p_deal_id: x.id, p_approve: true, p_note: null });
      if (error) { toast(error.message, 'error'); load(); return; }
    }
    toast(`Approved all ${rest.length} copies of “${d.title}”`);
    load();
  }

  async function review(d, approve) {
    const note = approve ? null : (notes[d.id] || '').trim();
    if (!approve && !note) { toast('Add a note so the business knows what to change', 'error'); return; }
    const { error } = await supabase.rpc('review_deal', { p_deal_id: d.id, p_approve: approve, p_note: note });
    if (error) { toast(error.message, 'error'); return; }
    toast(approve ? `“${d.title}” is live` : 'Sent back with your note');
    load();
  }

  if (!data) return <div className="skeleton-block" />;
  const now = new Date();
  const live = data.deals.filter((d) => d.status === 'live' && new Date(d.ends_at) > now).length;
  const sum = (k) => data.stats.reduce((s, r) => s + Number(r[k]), 0);
  const claimed = sum('claimed'); const redeemed = sum('redeemed'); const scans = sum('scans');
  const credit = data.balances.reduce((s, b) => s + Number(b.balance_cents), 0);
  const max = Math.max(1, ...data.stats.map((s) => Number(s.claimed)));

  return (
    <>
      <div className="kpis">
        <Kpi icon="bolt" tint="#FDE6EE" color="#D81F5C" label="Live deals now" value={live} />
        <Kpi icon="tag" tint="#EFE7FD" color="#6D28D9" label="Coupons claimed · 30 days" value={claimed} />
        <Kpi icon="check" tint="#E6EEF0" color="#2F6F7E" label="Redeemed · 30 days" value={redeemed} sub={claimed ? `${Math.round((redeemed / claimed) * 100)}% of claims` : null} />
        <Kpi icon="pin" tint="#F1E8F5" color="#5B3A8C" label="Cabin QR scans · 30 days" value={scans} />
        <Kpi hero icon="dollar" label="Credit outstanding" value={money(credit) || '$0'} sub={`${data.businesses.length} businesses · ${data.partners.filter((p) => p.is_active).length} partners`} />
      </div>

      <Today data={data} />

      {data.pending.length ? (<section className="card review-card">
        <div className="card-head">
          <h2>Waiting for your review {data.pending.length ? <span className="count-pill">{data.pending.length}</span> : null}</h2>
          <Link href="/admin/deals?status=pending_review" className="link-sm">Open in Deals</Link>
        </div>
        {data.pending.length === 0 ? <Empty title="All caught up">New deals from businesses land here before visitors see them.</Empty> : (
          <div className="review-list">
            {data.pending.filter((d, i, all) => !d.series_id || all.findIndex((x) => x.series_id === d.series_id) === i).map((d) => (
              <article key={d.id} className="review-item">
                <div className="review-badge" style={{ '--c': '#D81F5C' }}>{d.badge}<small>{d.badge_sub}</small></div>
                <div className="review-main">
                  <div className="biz">{d.businesses?.name}</div>
                  <b>{d.title}</b>
                  <div className="review-meta">
                    {d.deal_price_cents !== null ? <span>{money(d.deal_price_cents)}{d.regular_price_cents ? ` (was ${money(d.regular_price_cents)})` : ''}</span> : null}
                    <span>{d.coupon_limit} coupons</span><span>{new Date(d.starts_at) > new Date() ? `Starts ${formatTime(d.starts_at)}` : `Ends ${formatTime(d.ends_at)}`}</span>{d.series_id ? <span>Repeats</span> : null}
                  </div>
                  {d.fine_print ? <p>{d.fine_print}</p> : null}
                  <input className="note-input" placeholder="Note for the business if it needs changes" value={notes[d.id] || ''} onChange={(e) => setNotes({ ...notes, [d.id]: e.target.value })} />
                </div>
                <div className="review-actions">
                  {d.series_id && data.pending.filter((x) => x.series_id === d.series_id).length > 1
                    ? <button className="btn btn-green btn-sm" onClick={() => approveSeries(d)}><Icon name="check" size={16} color="#fff" width={2.6} />Approve all {data.pending.filter((x) => x.series_id === d.series_id).length}</button>
                    : <button className="btn btn-green btn-sm" onClick={() => review(d, true)}><Icon name="check" size={16} color="#fff" width={2.6} />Approve</button>}
                  <button className="btn btn-ghost btn-sm" onClick={() => review(d, false)}>Ask for changes</button>
                  <Link className="link-sm" href={`/admin/deals?edit=${d.id}`}>Edit first</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>) : null}

      <div className="grid2">
        <section className="card" style={{ flex: '2 1 460px' }}>
          <div className="card-head"><h2>Last 30 days</h2><div className="legend"><span><i style={{ background: '#DDD3F5' }} />Claimed</span><span><i style={{ background: '#6D28D9' }} />Redeemed</span></div></div>
          <div className="bars bars-30" role="img" aria-label={`Claimed ${claimed} and redeemed ${redeemed} coupons over 30 days`}>
            {data.stats.map((s) => (
              <div className="bar-col" key={s.day} title={`${new Date(s.day + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${s.claimed} claimed, ${s.redeemed} redeemed, ${s.scans} scans`}>
                <div className="bar bar-ghost" style={{ height: `${(Number(s.claimed) / max) * 160}px` }}>
                  <div className="bar-fill" style={{ height: `${Number(s.claimed) ? (Number(s.redeemed) / Number(s.claimed)) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="bar-axis"><span>{new Date(data.stats[0]?.day + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span><span>Today</span></div>
        </section>

        <section className="card" style={{ flex: '1 1 300px' }}>
          <div className="card-head"><h2>Latest coupon activity</h2><Link href="/admin/coupons" className="link-sm">All coupons</Link></div>
          {data.recent.length === 0 ? <Empty title="No coupons yet">Claims show up here as visitors use the app.</Empty> : (
            <ul className="activity">
              {data.recent.map((c) => (
                <li key={c.code}>
                  <span className={`dot-s ${c.redeemed_at ? 'on' : ''}`} />
                  <div><b>{c.deals?.businesses?.name}</b><span>{c.redeemed_at ? 'Redeemed' : 'Claimed'} · {c.deals?.title}</span></div>
                  <time>{formatTime(c.redeemed_at || c.created_at)}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <FeedbackFeed />
    </>
  );
}

function Kpi({ icon, tint, color, label, value, sub, hero }) {
  return (
    <div className={`kpi ${hero ? 'hero-kpi' : ''}`}>
      <span className="kpi-icon" style={{ background: hero ? 'rgba(255,255,255,.12)' : tint }}><Icon name={icon} size={18} color={hero ? '#F59E6B' : color} /></span>
      <span>{label}</span>
      <b>{value}</b>
      {sub ? <small className="kpi-sub">{sub}</small> : null}
    </div>
  );
}

// What needs Jay today, in the order to do it.
function Today({ data }) {
  const due = data.pipe.filter((r) => r.due);
  const stuck = data.pipe.filter((r) => r.stuck && !r.due);
  const people = [...due, ...stuck].slice(0, 4);
  const stageName = Object.fromEntries(STAGES.map((s) => [s.key, s.name]));
  const tiles = [
    { n: data.pending.length, label: 'Deals waiting for approval', href: '/admin/deals?status=pending_review', icon: 'bolt', hot: data.pending.length > 0 },
    { n: data.look.length, label: 'Instant deals to look over', href: '/admin/deals?status=needs_look', icon: 'check', hot: data.look.length > 0 },
    { n: due.length, label: 'Follow-ups due', href: '/admin/pipeline', icon: 'clock', hot: due.length > 0 },
    { n: stuck.length, label: 'Sign-ups that went quiet', href: '/admin/pipeline', icon: 'arrow', hot: stuck.length > 0 },
    { n: data.reports, label: 'Place reports to check', href: '/admin/directory', icon: 'pin', hot: data.reports > 0 },
    { n: data.claims, label: 'Listing claims to confirm', href: '/admin/directory', icon: 'tag', hot: data.claims > 0 },
  ];
  const clear = tiles.every((t) => !t.n);
  return (
    <section className="card today-card">
      <div className="card-head"><h2>{clear ? 'Nothing needs you right now' : 'Today’s list'}</h2>{clear ? <span className="today-clear"><Icon name="check" size={16} width={2.6} />All caught up</span> : null}</div>
      <div className="today-tiles">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className={`today-tile ${t.hot ? 'hot' : ''}`}>
            <span className="tt-icon"><Icon name={t.icon} size={16} width={2.4} /></span>
            <b>{t.n}</b><span>{t.label}</span>
          </Link>
        ))}
      </div>
      {people.length ? (
        <ul className="today-people">
          {people.map((r) => (
            <li key={(r.business_id || r.owner_email) + r.stage}>
              <span className={`tp-dot ${r.due ? 'due' : ''}`} />
              <div><b>{r.business_name || r.owner_name || r.owner_email}</b><span>{r.due ? `Follow-up due${r.followup_note ? `: ${r.followup_note}` : ''}` : r.stuck} · {stageName[r.stage]}</span></div>
              <Link href="/admin/pipeline" className="link-sm">Nudge</Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

// What visitors said after their visit, newest first. A thumbs down is worth a call to the owner.
function FeedbackFeed() {
  const [rows, setRows] = useState(null);
  useEffect(() => { supabase.rpc('admin_recent_feedback', { p_limit: 8 }).then(({ data, error }) => setRows(error ? [] : data || [])); }, []);
  if (!rows || !rows.length) return null;
  const up = rows.filter((r) => r.liked).length;
  return (
    <section className="card fb-feed">
      <div className="card-head"><h2>What visitors said</h2><span className="sub" style={{ margin: 0 }}>{up} of {rows.length} recent visits rated 👍</span></div>
      <ul className="activity">
        {rows.map((r, i) => (
          <li key={i}>
            <span className="fb-thumb" aria-label={r.liked ? 'Liked it' : 'Did not like it'}>{r.liked ? '👍' : '👎'}</span>
            <div><b><Link href={`/admin/businesses/${r.business_id}`}>{r.business_name}</Link></b><span>{r.note ? `“${r.note}”` : r.deal_title}</span></div>
            <time>{formatTime(r.created_at)}</time>
          </li>
        ))}
      </ul>
    </section>
  );
}

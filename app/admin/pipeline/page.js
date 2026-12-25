'use client';
// Sign-up pipeline: every business from first sign-up to paying, who is stuck, and the next nudge to send.
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { AdminPage, shortDate, useToast } from '@/components/admin';
import { Icon } from '@/components/ui';

const DAY = 86400000;
const localDay = (d) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T12:00:00`) : d);
const daysSince = (ts) => (ts ? Math.floor((Date.now() - new Date(ts).getTime()) / DAY) : null);

const STAGES = [
  { key: 'account_only', name: 'Account only', hint: 'Made an account, never set up a business', next: 'Finish setting up', color: '#8A8F8B' },
  { key: 'registered', name: 'Signed up', hint: 'Business created, no deal posted yet', next: 'Post a first deal', color: '#F59F00' },
  { key: 'posted', name: 'Posted', hint: 'Has posted, no claims yet', next: 'Get a first claim', color: '#4C6EF5' },
  { key: 'claimed', name: 'Claims', hint: 'Visitors claimed, none redeemed yet', next: 'Redeem a coupon', color: '#AE3EC9' },
  { key: 'activated', name: 'Brought visitors', hint: 'At least one coupon redeemed', next: 'Pick a plan', color: '#E8326A' },
  { key: 'committed', name: 'Plan picked', hint: 'Chose the plan they’ll keep', next: 'Add a card', color: '#1F9A5B' },
];

function stageOf(r) {
  if (!r.business_id) return 'account_only';
  if (r.tier) return 'committed';
  if (r.redemptions > 0) return 'activated';
  if (r.claims > 0) return 'claimed';
  if (r.deals_posted > 0) return 'posted';
  return 'registered';
}

// Why this business needs attention, if it does.
function stuck(r) {
  const age = daysSince(r.created_at);
  const seen = daysSince(r.last_sign_in_at);
  const lastDeal = daysSince(r.last_deal_at);
  if (!r.business_id && age >= 2) return `Signed up ${age} days ago and never finished`;
  if (r.business_id && !r.deals_posted && age >= 3) return `${age} days without a first deal`;
  if (r.deals_posted && !r.live_now && lastDeal !== null && lastDeal >= 14) return `No new deal in ${lastDeal} days`;
  if (seen !== null && seen >= 21) return `Hasn’t signed in for ${seen} days`;
  return null;
}

const NUDGES = {
  account_only: (r) => ({ subject: 'Finish setting up Holler (2 minutes)', body: `Hi${r.owner_name ? ` ${r.owner_name.split(' ')[0]}` : ''},\n\nThanks for creating a Holler account. You’re one step away: add your business at https://hollerdeals.com/business/signup and post your first deal for your slowest hour.\n\nIt’s free for founding members through April 30, 2027. Happy to walk you through it by phone if that’s easier.\n\nJay\nHoller Deals · jay@hollerdeals.com` }),
  registered: (r) => ({ subject: `Your first Holler deal for ${r.business_name}`, body: `Hi${r.owner_name ? ` ${r.owner_name.split(' ')[0]}` : ''},\n\nWhen is ${r.business_name} slowest? Post a deal for just that window, like “$10 off for the next 2 hours, 20 coupons.” It takes about 30 seconds: https://hollerdeals.com/business/deals/new\n\nIf you’d like, reply with your slowest time and I’ll set the first one up for you.\n\nJay\nHoller Deals · jay@hollerdeals.com` }),
  posted: (r) => ({ subject: 'Getting your first Holler claim', body: `Hi${r.owner_name ? ` ${r.owner_name.split(' ')[0]}` : ''},\n\nYour deal is up. Two things that bring the first claims fastest:\n1. Print your counter card (Dashboard → Print a counter card) and put it by the register.\n2. Post the same deal during your slowest hour with the “Slow right now?” button.\n\nJay\nHoller Deals · jay@hollerdeals.com` }),
  claimed: (r) => ({ subject: 'Visitors are claiming your Holler deal', body: `Hi${r.owner_name ? ` ${r.owner_name.split(' ')[0]}` : ''},\n\nVisitors have claimed ${r.claims} coupon${r.claims === 1 ? '' : 's'} at ${r.business_name}. When they come in, staff type the 4-letter code on the Redeem screen, or give each employee a PIN on the Staff page so they don’t need your login.\n\nJay\nHoller Deals · jay@hollerdeals.com` }),
  activated: (r) => ({ subject: `${r.business_name}: pick the plan you’ll keep`, body: `Hi${r.owner_name ? ` ${r.owner_name.split(' ')[0]}` : ''},\n\nHoller has brought ${r.redemptions} redeemed coupon${r.redemptions === 1 ? '' : 's'} to ${r.business_name} so far. When you have a minute, pick the plan you’ll keep after April 30 at https://hollerdeals.com/business/plan. Founding members get 40% off their first year, and nothing is charged before May 1.\n\nJay\nHoller Deals · jay@hollerdeals.com` }),
  committed: (r) => ({ subject: 'Thanks for choosing Holler', body: `Hi${r.owner_name ? ` ${r.owner_name.split(' ')[0]}` : ''},\n\nThanks for picking ${r.tier ? r.tier[0].toUpperCase() + r.tier.slice(1) : 'a plan'}. I’ll email before card payments open in March. Anything I can do to bring you more visitors?\n\nJay\nHoller Deals · jay@hollerdeals.com` }),
};

export default function PipelinePage() {
  return <AdminPage title="Sign-up pipeline" sub="From first sign-up to paying">{() => <Pipeline />}</AdminPage>;
}

function Pipeline() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [view, setView] = useState('stuck');
  const [hasFollowups, setHasFollowups] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    const rpc = await supabase.rpc('admin_pipeline');
    if (!rpc.error) { setRows(rpc.data || []); setHasFollowups(true); return; }
    // Before the pipeline database function exists, build the same view from tables admins can already read.
    const [b, d, c, a] = await Promise.all([
      supabase.from('businesses').select('*'),
      supabase.from('deals').select('id,business_id,created_at,status,starts_at,ends_at'),
      supabase.from('claims').select('deal_id,redeemed_at'),
      supabase.rpc('admin_list_accounts'),
    ]);
    const dealBiz = Object.fromEntries((d.data || []).map((x) => [x.id, x.business_id]));
    const now = new Date();
    const out = (b.data || []).map((biz) => {
      const ds = (d.data || []).filter((x) => x.business_id === biz.id);
      const cs = (c.data || []).filter((x) => dealBiz[x.deal_id] === biz.id);
      const owner = (a.data || []).find((x) => x.business_id === biz.id && x.role !== 'admin');
      return {
        business_id: biz.id, business_name: biz.name, category: biz.category, status: biz.status, tier: biz.tier || null,
        created_at: biz.created_at, owner_email: owner?.email || biz.contact_email, owner_name: owner?.full_name || biz.contact_name,
        last_sign_in_at: owner?.last_sign_in_at || null, contact_phone: biz.phone,
        deals_posted: ds.length,
        last_deal_at: ds.reduce((m, x) => (!m || x.created_at > m ? x.created_at : m), null),
        live_now: ds.filter((x) => x.status === 'live' && new Date(x.starts_at) <= now && new Date(x.ends_at) > now).length,
        claims: cs.length, redemptions: cs.filter((x) => x.redeemed_at).length,
      };
    });
    (a.data || []).filter((x) => !x.business_id && x.role !== 'admin').forEach((x) => out.push({
      business_id: null, business_name: null, created_at: x.created_at, owner_email: x.email, owner_name: x.full_name,
      last_sign_in_at: x.last_sign_in_at, deals_posted: 0, claims: 0, redemptions: 0, live_now: 0,
    }));
    setRows(out);
  }, []);
  useEffect(() => { load(); }, [load]);

  const enriched = useMemo(() => (rows || []).map((r) => ({
    ...r,
    deals_posted: Number(r.deals_posted || 0), claims: Number(r.claims || 0), redemptions: Number(r.redemptions || 0), live_now: Number(r.live_now || 0),
    stage: stageOf({ ...r, deals_posted: Number(r.deals_posted || 0), claims: Number(r.claims || 0), redemptions: Number(r.redemptions || 0) }),
    stuck: stuck({ ...r, deals_posted: Number(r.deals_posted || 0), live_now: Number(r.live_now || 0) }),
    due: r.next_followup_at && localDay(r.next_followup_at) <= new Date(),
  })), [rows]);

  if (rows === null) return <div className="skeleton-block" />;

  const byStage = Object.fromEntries(STAGES.map((s) => [s.key, enriched.filter((r) => r.stage === s.key)]));
  const attention = enriched.filter((r) => r.stuck || r.due).sort((x, y) => (y.due ? 1 : 0) - (x.due ? 1 : 0) || new Date(x.created_at) - new Date(y.created_at));
  const total = enriched.length || 1;

  async function saveFollowup(r, date, note) {
    const { error } = await supabase.rpc('admin_set_followup', { p_business_id: r.business_id, p_date: date || null, p_note: note || null });
    if (error) { toast(error.message, 'error'); return; }
    toast(date ? `Follow-up set for ${shortDate(localDay(date))}` : 'Follow-up cleared'); setEditing(null); load();
  }

  return (
    <div className="pipe">
      <div className="pipe-funnel" role="list" aria-label="Businesses by stage">
        {STAGES.map((s) => {
          const n = byStage[s.key].length;
          return (
            <button key={s.key} type="button" role="listitem" className={`pf-step ${view === s.key ? 'on' : ''}`} onClick={() => setView(view === s.key ? 'stuck' : s.key)}>
              <span className="pf-bar"><i style={{ width: `${Math.max(4, (n / total) * 100)}%`, background: s.color }} /></span>
              <b>{n}</b>
              <span className="pf-name">{s.name}</span>
              <small>{s.hint}</small>
            </button>
          );
        })}
      </div>

      <div className="toolbar">
        <div className="seg">
          <button type="button" className={view === 'stuck' ? 'on' : ''} onClick={() => setView('stuck')}>Needs attention ({attention.length})</button>
          <button type="button" className={view === 'all' ? 'on' : ''} onClick={() => setView('all')}>Everyone ({enriched.length})</button>
        </div>
        {!hasFollowups ? <small className="muted">Follow-up dates turn on once the plans database change is approved.</small> : null}
      </div>

      <section className="pipe-list">
        {(view === 'stuck' ? attention : view === 'all' ? enriched : byStage[view] || []).map((r) => {
          const st = STAGES.find((s) => s.key === r.stage);
          const n = NUDGES[r.stage](r);
          const mail = r.owner_email ? `mailto:${r.owner_email}?subject=${encodeURIComponent(n.subject)}&body=${encodeURIComponent(n.body)}` : null;
          const key = r.business_id || r.owner_email;
          return (
            <article key={key} className="pipe-card">
              <div className="pc-main">
                <span className="pc-stage" style={{ background: st.color }}>{st.name}</span>
                <h3>{r.business_name || r.owner_name || r.owner_email}</h3>
                <div className="pc-meta">
                  <span>Joined {shortDate(r.created_at)}</span>
                  {r.owner_email ? <span>{r.owner_email}</span> : null}
                  {r.contact_phone ? <a href={`tel:${r.contact_phone}`}>{r.contact_phone}</a> : null}
                  <span>{r.last_sign_in_at ? `Last signed in ${daysSince(r.last_sign_in_at)}d ago` : 'Never signed in'}</span>
                </div>
                <div className="pc-stats">
                  <span><b>{r.deals_posted}</b> deals</span><span><b>{r.live_now}</b> live</span><span><b>{r.claims}</b> claims</span><span><b>{r.redemptions}</b> redeemed</span>
                </div>
                {r.stuck ? <div className="pc-stuck"><Icon name="clock" size={14} width={2.4} />{r.stuck}</div> : null}
                {r.next_followup_at ? <div className={`pc-follow ${r.due ? 'due' : ''}`}>Follow up {shortDate(localDay(r.next_followup_at))}{r.followup_note ? `: ${r.followup_note}` : ''}</div> : null}
              </div>
              <div className="pc-side">
                <small>Next step</small>
                <b>{st.next}</b>
                <div className="pc-actions">
                  {mail ? <a className="btn btn-orange btn-sm" href={mail}>Email a nudge</a> : null}
                  {r.business_id ? <Link className="btn btn-ghost btn-sm" href={`/admin/businesses/${r.business_id}`}>Open</Link> : null}
                  {r.business_id && hasFollowups ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(editing === key ? null : key)}>Follow up</button> : null}
                </div>
                {editing === key ? <FollowupForm r={r} onSave={saveFollowup} /> : null}
              </div>
            </article>
          );
        })}
        {(view === 'stuck' ? attention : view === 'all' ? enriched : byStage[view] || []).length === 0 ? (
          <div className="card"><b>Nobody here right now.</b> <span className="muted">Pick another stage above.</span></div>
        ) : null}
      </section>
    </div>
  );
}

function FollowupForm({ r, onSave }) {
  const [date, setDate] = useState(r.next_followup_at || new Date(Date.now() + 3 * DAY).toLocaleDateString('en-CA'));
  const [note, setNote] = useState(r.followup_note || '');
  return (
    <form className="pc-followform" onSubmit={(e) => { e.preventDefault(); onSave(r, date, note); }}>
      <input type="date" value={date || ''} onChange={(e) => setDate(e.target.value)} aria-label="Follow-up date" />
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note, e.g. call after lunch rush" aria-label="Follow-up note" />
      <div className="pc-actions">
        <button className="btn btn-green btn-sm">Save</button>
        {r.next_followup_at ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => onSave(r, null, null)}>Clear</button> : null}
      </div>
    </form>
  );
}

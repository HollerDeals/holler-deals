'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { formatTime, money, timeLeft, CATEGORY_COLORS } from '@/lib/util';
import { AdminPage, CATEGORIES, Empty, STATUS_LABEL, shortDate, toCents, useToast } from '@/components/admin';
import { Icon } from '@/components/ui';
import { PhotoPicker } from '@/components/photo-picker';
import { GalleryPicker } from '@/components/gallery-picker';
import { ListingLinks } from '@/components/listing-links';

export default function AdminBusinessPage() {
  return <AdminPage title="" sub="">{() => <Business />}</AdminPage>;
}

function Business() {
  const { id } = useParams();
  const router = useRouter();
  const toast = useToast();
  const [b, setB] = useState(null);
  const [form, setForm] = useState(null);
  const [deals, setDeals] = useState([]);
  const [claims, setClaims] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [team, setTeam] = useState([]);
  const [credit, setCredit] = useState({ sign: 1, amount: '', reason: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [biz, d, c, l, accts] = await Promise.all([
      supabase.from('businesses').select('*').eq('id', id).maybeSingle(),
      supabase.from('deals').select('*').eq('business_id', id).order('created_at', { ascending: false }),
      supabase.from('claims').select('id,deal_id,created_at,redeemed_at,deals!inner(business_id,deal_price_cents)').eq('deals.business_id', id),
      supabase.from('credit_ledger').select('*').eq('business_id', id).order('created_at', { ascending: false }),
      supabase.rpc('admin_list_accounts'),
    ]);
    if (!biz.data) { setB(false); return; }
    setB(biz.data); setForm(clean(biz.data)); setDeals(d.data || []); setClaims(c.data || []); setLedger(l.data || []);
    setTeam((accts.data || []).filter((a) => a.business_id === id));
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (b === false) return <Empty title="Business not found"><Link href="/admin/businesses">Back to businesses</Link></Empty>;
  if (!b || !form) return <div className="skeleton-block" />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const dirty = JSON.stringify(clean(b)) !== JSON.stringify(form);
  const balance = ledger.reduce((s, r) => s + r.amount_cents, 0);
  const redeemed = claims.filter((c) => c.redeemed_at);
  const sales = redeemed.reduce((s, c) => s + (c.deals?.deal_price_cents || 0), 0);
  const now = new Date();
  const liveDeals = deals.filter((d) => d.status === 'live' && new Date(d.ends_at) > now);

  async function save() {
    if (!form.name.trim()) { toast('The business needs a name', 'error'); return; }
    setSaving(true);
    const { error } = await supabase.from('businesses').update({ ...form, name: form.name.trim(), ...(form.tier !== (b.tier ?? null) ? { tier_chosen_at: form.tier ? new Date().toISOString() : null } : {}) }).eq('id', id);
    setSaving(false);
    if (error) { toast(error.message, 'error'); return; }
    toast('Business saved'); load();
  }

  async function addCredit(e) {
    e.preventDefault();
    const cents = toCents(credit.amount);
    if (!cents || cents <= 0) { toast('Enter an amount above $0', 'error'); return; }
    if (!credit.reason.trim()) { toast('Add a reason, like “Founding member bonus”', 'error'); return; }
    if (credit.sign < 0 && cents > balance && !window.confirm(`That takes the balance below $0 (to ${money(balance - cents)}). Continue?`)) return;
    const { error } = await supabase.rpc('admin_adjust_credit', { p_business_id: id, p_amount_cents: credit.sign * cents, p_reason: credit.reason.trim() });
    if (error) { toast(error.message, 'error'); return; }
    toast(credit.sign > 0 ? `Added ${money(cents)} credit` : `Removed ${money(cents)} credit`);
    setCredit({ sign: 1, amount: '', reason: '' }); load();
  }

  async function remove() {
    const typed = window.prompt(`This deletes ${b.name}, its ${deals.length} deal(s), their coupons and its credit history. It can’t be undone.\n\nType the business name to confirm:`);
    if (typed === null) return;
    if (typed.trim() !== b.name.trim()) { toast('The name didn’t match, so nothing was deleted', 'error'); return; }
    const { error } = await supabase.from('businesses').delete().eq('id', id);
    if (error) { toast(error.message, 'error'); return; }
    toast('Business deleted'); router.replace('/admin/businesses');
  }

  return (
    <>
      <div className="detail-head">
        <Link href="/admin/businesses" className="back-link">← Businesses</Link>
        <div className="detail-title">
          <span className="avatar lg" style={{ background: CATEGORY_COLORS[b.category] }}>{b.name.slice(0, 1)}</span>
          <div>
            <h1>{b.name}</h1>
            <div className="detail-meta"><span className={`status s-${b.status}`}>{b.status}</span><span>{b.tier ? `${b.tier[0].toUpperCase() + b.tier.slice(1)} plan` : 'No plan picked yet'}</span>{b.founding_member ? <span>Founding member</span> : null}{b.referred_by ? <ReferredBy id={b.referred_by} /> : null}<span>Joined {shortDate(b.created_at)}</span></div>
          </div>
          <span style={{ flex: 1 }} />
          <Link href={`/admin/businesses/${id}/results`} className="btn btn-ghost btn-sm"><Icon name="check" size={16} width={2.4} />Results report</Link>
          <Link href={`/admin/deals?edit=new&business=${id}`} className="btn btn-orange btn-sm"><Icon name="plus" size={16} color="#fff" width={2.4} />New deal for them</Link>
        </div>
      </div>

      <div className="kpis">
        <div className="kpi"><span>Live deals</span><b>{liveDeals.length}</b></div>
        <div className="kpi"><span>Coupons claimed</span><b>{claims.length}</b></div>
        <div className="kpi"><span>Redeemed</span><b>{redeemed.length}</b></div>
        <div className="kpi"><span>Sales through Holler</span><b>{money(sales) || '$0'}</b></div>
        <div className="kpi hero-kpi"><span>Credit balance</span><b>{money(balance) || '$0'}</b></div>
      </div>

      <div className="grid2">
        <section className="card" style={{ flex: '3 1 460px' }}>
          <div className="card-head"><h2>Details</h2>{dirty ? <span className="unsaved">Unsaved changes</span> : null}</div>
          <div className="form">
            <label className="field">Business name<input value={form.name} onChange={set('name')} /></label>
            <div className="field">Category<div className="seg">{CATEGORIES.map((c) => <button type="button" key={c} className={form.category === c ? 'on' : ''} onClick={() => setForm({ ...form, category: c })}>{c}</button>)}</div></div>
            <label className="field">Address<input value={form.address} onChange={set('address')} /></label>
            <div className="fields">
              <label className="field">Phone<input type="tel" value={form.phone} onChange={set('phone')} /></label>
              <label className="field">Website<input value={form.website} onChange={set('website')} placeholder="https://" /></label>
            </div>
            <div className="fields">
              <label className="field">Contact name<input value={form.contact_name} onChange={set('contact_name')} /></label>
              <label className="field">Contact email<input type="email" value={form.contact_email} onChange={set('contact_email')} /></label>
            </div>
            <label className="field">Short description<textarea value={form.description} onChange={set('description')} placeholder="What visitors should know about them" /></label>
            <div className="fields">
              <div className="field">Plan they’ll keep<div className="seg">{[[null, 'Not picked'], ['trailhead', 'Trailhead'], ['ridge', 'Ridge'], ['summit', 'Summit']].map(([v, l]) => <button type="button" key={l} className={form.tier === v ? 'on' : ''} onClick={() => setForm({ ...form, tier: v })}>{l}</button>)}</div><small>Owners pick this on their Your plan page. Set it here if they tell you by phone.</small></div>
              <div className="field">Billing
                <select value={form.billing_status} onChange={set('billing_status')}>
                  {[['founding_free', 'Founding · free until May 1'], ['trial', 'Card on file, not charged yet'], ['active', 'Paying'], ['past_due', 'Payment failed'], ['canceled', 'Canceled'], ['none', 'No billing']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <small>Updates on its own once card payments are connected.</small>
              </div>
              <div className="field">Instant posting
                <div className="seg">
                  {[[null, 'Automatic'], [true, 'Always instant'], [false, 'Always review']].map(([v, l]) => <button type="button" key={l} className={form.auto_approve === v ? 'on' : ''} onClick={() => setForm({ ...form, auto_approve: v })}>{l}</button>)}
                </div>
                <small>Automatic: deals go live instantly once they have 3 approved deals and no rejection in 30 days. You still get an alert to review each one.</small>
              </div>
              <div className="field">Status<div className="seg">{['active', 'new', 'paused'].map((p) => <button type="button" key={p} className={form.status === p ? 'on' : ''} onClick={() => setForm({ ...form, status: p })}>{p[0].toUpperCase() + p.slice(1)}</button>)}</div><small>Paused hides their deals from visitors</small></div>
            </div>
            <label className="field">Private admin notes<textarea value={form.admin_notes} onChange={set('admin_notes')} placeholder="Only admins see this" /></label>
            <div className="form-actions">
              <button className="btn btn-ghost btn-sm danger" onClick={remove}>Delete business</button>
              <span style={{ flex: 1 }} />
              {dirty ? <button className="btn btn-ghost btn-sm" onClick={() => setForm(clean(b))}>Discard</button> : null}
              <button className="btn btn-green btn-sm" onClick={save} disabled={!dirty || saving}>{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </div>
        </section>

        <div style={{ flex: '2 1 320px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <PhotoPicker businessId={id} current={b.photo_path} onMessage={(m) => m && toast(m.text, m.type === 'error' ? 'error' : 'success')} />
          <GalleryPicker businessId={id} current={b.gallery} onMessage={(m) => m && toast(m.text, m.type === 'error' ? 'error' : 'success')} />
          <ListingLinks businessId={id} toast={toast} />
          <section className="card credit-card">
            <div className="card-head"><h2>Credits</h2><b className="balance">{money(balance) || '$0'}</b></div>
            <form className="form" onSubmit={addCredit}>
              <div className="seg seg-2">
                <button type="button" className={credit.sign > 0 ? 'on' : ''} onClick={() => setCredit({ ...credit, sign: 1 })}>Add credit</button>
                <button type="button" className={credit.sign < 0 ? 'on' : ''} onClick={() => setCredit({ ...credit, sign: -1 })}>Remove credit</button>
              </div>
              <div className="fields">
                <label className="field">Amount ($)<input inputMode="decimal" value={credit.amount} onChange={(e) => setCredit({ ...credit, amount: e.target.value })} placeholder="50" /></label>
                <label className="field">Reason<input value={credit.reason} onChange={(e) => setCredit({ ...credit, reason: e.target.value })} placeholder="Founding member bonus" /></label>
              </div>
              <button className="btn btn-green btn-sm">{credit.sign > 0 ? 'Add credit' : 'Remove credit'}</button>
            </form>
            {ledger.length ? (
              <ul className="ledger">
                {ledger.map((r) => (
                  <li key={r.id}><div><b>{r.reason}</b><span>{formatTime(r.created_at)}</span></div><b className={r.amount_cents > 0 ? 'plus' : 'minus'}>{r.amount_cents > 0 ? '+' : '−'}{money(Math.abs(r.amount_cents))}</b></li>
                ))}
              </ul>
            ) : <p className="sub" style={{ margin: '12px 0 0' }}>No credit given yet. Credits will pay down Holler fees once billing is turned on.</p>}
          </section>

          <section className="card">
            <div className="card-head"><h2>Team logins</h2><Link className="link-sm" href="/admin/accounts">Manage</Link></div>
            {team.length === 0 ? <p className="sub" style={{ margin: 0 }}>No one can sign in for this business yet. When the owner signs up, link their account from Accounts.</p> : (
              <ul className="ledger">{team.map((a) => <li key={a.user_id}><div><b>{a.full_name || a.email}</b><span>{a.email}</span></div><span className="status s-active cap">{a.role}</span></li>)}</ul>
            )}
          </section>
        </div>
      </div>

      <section className="card flush">
        <div className="card-head pad"><h2>Their deals</h2><Link className="link-sm" href={`/admin/deals?edit=new&business=${id}`}>+ New deal</Link></div>
        {deals.length === 0 ? <Empty title="No deals yet">Create one for them to get started.</Empty> : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Deal</th><th>Status</th><th>Runs</th><th className="num">Claimed</th></tr></thead>
              <tbody>
                {deals.map((d) => {
                  const st = d.status === 'live' && new Date(d.ends_at) < now ? 'ended' : d.status;
                  return (
                    <tr key={d.id} className="clickable" onClick={() => router.push(`/admin/deals?edit=${d.id}`)}>
                      <td><div className="cell-deal"><span className="mini-badge">{d.badge}</span><b>{d.title}</b></div></td>
                      <td><span className={`status s-${st}`}>{STATUS_LABEL[st]}</span></td>
                      <td className="muted">{st === 'live' ? timeLeft(d.ends_at) : formatTime(d.ends_at)}</td>
                      <td className="num">{claims.filter((c) => c.deal_id === d.id).length} / {d.coupon_limit}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function clean(b) {
  const keys = ['name', 'category', 'address', 'phone', 'website', 'contact_name', 'contact_email', 'description', 'plan', 'status', 'admin_notes'];
  const out = Object.fromEntries(keys.map((k) => [k, b[k] ?? '']));
  out.auto_approve = b.auto_approve ?? null;
  out.tier = b.tier ?? null;
  out.billing_status = b.billing_status || 'founding_free';
  return out;
}

function ReferredBy({ id }) {
  const [name, setName] = useState('');
  useEffect(() => { supabase.from('businesses').select('name').eq('id', id).maybeSingle().then(({ data }) => setName(data?.name || '')); }, [id]);
  return name ? <span>Invited by <Link href={`/admin/businesses/${id}`}>{name}</Link></span> : null;
}

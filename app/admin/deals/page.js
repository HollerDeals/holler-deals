'use client';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { formatTime, money, timeLeft } from '@/lib/util';
import { AdminPage, DEAL_STATUSES, Drawer, Empty, Filters, SearchBox, STATUS_LABEL, fromCents, fromLocalInput, toCents, toLocalInput, useToast } from '@/components/admin';
import { Icon } from '@/components/ui';

export default function AdminDealsPage() {
  return (
    <Suspense>
      <AdminPage title="Deals" sub="Every deal on Holler" actions={<NewDealButton />}>{() => <Deals />}</AdminPage>
    </Suspense>
  );
}

function NewDealButton() {
  const router = useRouter();
  return <button className="btn btn-orange btn-sm" onClick={() => router.push('/admin/deals?edit=new')}><Icon name="plus" size={16} color="#fff" width={2.4} />New deal</button>;
}

const BLANK = { business_id: '', title: '', badge: '', badge_sub: '', regular: '', price: '', fine_print: '', starts_at: '', ends_at: '', coupon_limit: 25, is_indoor: false, status: 'live', review_note: '' };

function Deals() {
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const editId = params.get('edit');
  const [deals, setDeals] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [claims, setClaims] = useState({});
  const [status, setStatus] = useState(params.get('status') || 'all');
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [d, b, c] = await Promise.all([
      supabase.from('deals').select('*, businesses(name,category)').order('created_at', { ascending: false }),
      supabase.from('businesses').select('id,name,category').order('name'),
      supabase.from('claims').select('deal_id,redeemed_at'),
    ]);
    const counts = {};
    (c.data || []).forEach((r) => { counts[r.deal_id] ??= { claimed: 0, redeemed: 0 }; counts[r.deal_id].claimed++; if (r.redeemed_at) counts[r.deal_id].redeemed++; });
    setDeals(d.data || []); setBusinesses(b.data || []); setClaims(counts);
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!editId || !deals) { setForm(null); return; }
    if (editId === 'new') {
      const start = new Date(); const end = new Date(Date.now() + 3 * 3600000);
      setForm({ ...BLANK, business_id: params.get('business') || '', starts_at: toLocalInput(start.toISOString()), ends_at: toLocalInput(end.toISOString()) });
      return;
    }
    const d = deals.find((x) => x.id === editId);
    if (d) setForm({ ...d, regular: fromCents(d.regular_price_cents), price: fromCents(d.deal_price_cents), starts_at: toLocalInput(d.starts_at), ends_at: toLocalInput(d.ends_at), badge_sub: d.badge_sub || '', fine_print: d.fine_print || '', review_note: d.review_note || '' });
  }, [editId, deals, params]);

  const close = useCallback(() => router.replace('/admin/deals' + (status !== 'all' ? `?status=${status}` : '')), [router, status]);

  const now = new Date();
  const effective = (d) => (d.status === 'live' && new Date(d.ends_at) < now ? 'ended' : d.status === 'live' && new Date(d.starts_at) > now ? 'scheduled' : d.status);
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (deals || []).filter((d) => (status === 'all' || (status === 'needs_look' ? (d.auto_approved && !d.admin_checked_at) : effective(d) === status)) && (!term || `${d.title} ${d.businesses?.name}`.toLowerCase().includes(term)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deals, status, q]);
  const needsLook = (d) => d.auto_approved && !d.admin_checked_at;
  const count = (s) => (deals || []).filter((d) => (s === 'needs_look' ? needsLook(d) : effective(d) === s)).length;

  async function save() {
    if (!form.business_id || !form.title.trim() || !form.badge.trim()) { toast('Business, headline and badge are required', 'error'); return; }
    if (new Date(form.ends_at) <= new Date(form.starts_at)) { toast('The end time must be after the start time', 'error'); return; }
    setBusy(true);
    const row = {
      business_id: form.business_id, title: form.title.trim(), badge: form.badge.trim(), badge_sub: form.badge_sub.trim() || null,
      regular_price_cents: toCents(form.regular), deal_price_cents: toCents(form.price), fine_print: form.fine_print.trim() || null,
      starts_at: fromLocalInput(form.starts_at), ends_at: fromLocalInput(form.ends_at), coupon_limit: parseInt(form.coupon_limit, 10) || 1,
      is_indoor: !!form.is_indoor, status: form.status, review_note: form.review_note.trim() || null,
    };
    const res = editId === 'new' ? await supabase.from('deals').insert(row) : await supabase.from('deals').update(row).eq('id', editId);
    setBusy(false);
    if (res.error) { toast(res.error.message, 'error'); return; }
    toast(editId === 'new' ? 'Deal created' : 'Deal saved');
    await load(); close();
  }

  async function duplicate() {
    const start = new Date(); const end = new Date(Date.now() + (new Date(form.ends_at) - new Date(form.starts_at)));
    router.replace('/admin/deals?edit=new');
    setTimeout(() => setForm({ ...form, id: undefined, status: 'pending_review', starts_at: toLocalInput(start.toISOString()), ends_at: toLocalInput(end.toISOString()) }), 0);
  }

  async function remove() {
    const n = claims[editId]?.claimed || 0;
    if (!window.confirm(`Delete “${form.title}”?${n ? ` Its ${n} claimed coupon${n === 1 ? '' : 's'} will be deleted too.` : ''} This can’t be undone.`)) return;
    const { error } = await supabase.from('deals').delete().eq('id', editId);
    if (error) { toast(error.message, 'error'); return; }
    toast('Deal deleted'); await load(); close();
  }

  async function markChecked() {
    setBusy(true);
    const { error } = await supabase.rpc('mark_deal_checked', { p_deal_id: editId });
    setBusy(false);
    if (error) { toast(error.message, 'error'); return; }
    toast('Marked as checked'); window.dispatchEvent(new Event('holler:needs-look')); await load(); close();
  }

  async function takeDown() {
    const note = window.prompt('Tell the business what to change (shown on their dashboard):', 'Please update this deal before it goes back live.');
    if (note === null) return;
    setBusy(true);
    const { error } = await supabase.rpc('review_deal', { p_deal_id: editId, p_approve: false, p_note: note || null });
    setBusy(false);
    if (error) { toast(error.message, 'error'); return; }
    toast('Deal taken down and sent back to the business'); window.dispatchEvent(new Event('holler:needs-look')); await load(); close();
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <>
      <div className="toolbar">
        <Filters value={status} onChange={setStatus} options={[['all', 'All', deals?.length], ['needs_look', 'Needs a look', count('needs_look')], ...DEAL_STATUSES.map(([k, l]) => [k, l, count(k)]), ['scheduled', 'Scheduled', count('scheduled')]]} />
        <SearchBox value={q} onChange={setQ} placeholder="Search deals or businesses" />
      </div>
      <section className="card flush">
        {deals === null ? <div className="skeleton-block" /> : filtered.length === 0 ? <Empty title="No deals match">Try another filter or search.</Empty> : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Deal</th><th>Business</th><th>Status</th><th>Runs</th><th className="num">Claimed</th><th className="num">Redeemed</th></tr></thead>
              <tbody>
                {filtered.map((d) => {
                  const st = effective(d); const c = claims[d.id] || { claimed: 0, redeemed: 0 };
                  return (
                    <tr key={d.id} className="clickable" onClick={() => router.replace(`/admin/deals?edit=${d.id}`)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && router.replace(`/admin/deals?edit=${d.id}`)}>
                      <td><div className="cell-deal"><span className="mini-badge">{d.badge}</span><b>{d.title}</b>{needsLook(d) ? <span className="tag-look">Needs a look</span> : d.auto_approved ? <span className="tag-instant">Instant</span> : null}{d.series_id ? <span className="repeat-tag">Repeats</span> : null}</div></td>
                      <td>{d.businesses?.name}</td>
                      <td><span className={`status s-${st}`}>{st === 'scheduled' ? 'Scheduled' : STATUS_LABEL[st]}</span></td>
                      <td className="muted">{st === 'live' ? timeLeft(d.ends_at) : formatTime(d.ends_at)}</td>
                      <td className="num">{c.claimed} / {d.coupon_limit}</td>
                      <td className="num">{c.redeemed}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Drawer open={!!form} title={editId === 'new' ? 'New deal' : 'Edit deal'} onClose={close}
        footer={form ? (
          <>
            {editId !== 'new' ? <button className="btn btn-ghost btn-sm danger" onClick={remove}>Delete</button> : null}
            {editId !== 'new' ? <button className="btn btn-ghost btn-sm" onClick={duplicate}>Duplicate</button> : null}
            <span style={{ flex: 1 }} />
            <button className="btn btn-ghost btn-sm" onClick={close}>Cancel</button>
            <button className="btn btn-green btn-sm" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save deal'}</button>
          </>
        ) : null}>
        {form ? (
          <div className="form">
            {editId !== 'new' && form.auto_approved && !form.admin_checked_at ? (
              <div className="look-banner">
                <div><b>Went live instantly</b><span>{form.businesses?.name} is a trusted business, so this deal skipped the review line {form.approved_at ? formatTime(form.approved_at) : ''}. Give it a quick look.</span></div>
                <div className="look-actions">
                  <button type="button" className="btn btn-green btn-sm" onClick={markChecked} disabled={busy}>Looks good</button>
                  <button type="button" className="btn btn-ghost btn-sm danger" onClick={takeDown} disabled={busy}>Take it down</button>
                </div>
              </div>
            ) : null}
            {editId !== 'new' && claims[editId] ? <div className="info-strip">{claims[editId].claimed} claimed · {claims[editId].redeemed} redeemed</div> : null}
            <label className="field">Business
              <select value={form.business_id} onChange={set('business_id')}>
                <option value="">Choose a business…</option>
                {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
            <label className="field">Headline<input value={form.title} maxLength={70} onChange={set('title')} placeholder="40% off unlimited laps" /></label>
            <div className="fields">
              <label className="field">Badge<input value={form.badge} maxLength={10} onChange={set('badge')} placeholder="40%" /><small>Big text on the card</small></label>
              <label className="field">Under the badge<input value={form.badge_sub} maxLength={12} onChange={set('badge_sub')} placeholder="OFF" /></label>
            </div>
            <div className="fields">
              <label className="field">Regular price ($)<input inputMode="decimal" value={form.regular} onChange={set('regular')} placeholder="45" /></label>
              <label className="field">Deal price ($)<input inputMode="decimal" value={form.price} onChange={set('price')} placeholder="27" /></label>
              <label className="field">Coupon limit<input inputMode="numeric" value={form.coupon_limit} onChange={set('coupon_limit')} /></label>
            </div>
            <div className="fields">
              <label className="field">Starts<input type="datetime-local" value={form.starts_at} onChange={set('starts_at')} /></label>
              <label className="field">Ends<input type="datetime-local" value={form.ends_at} onChange={set('ends_at')} /></label>
            </div>
            <label className="field">Fine print<textarea value={form.fine_print} onChange={set('fine_print')} placeholder="One per person. Not valid with other offers." /></label>
            <div className="field">Status
              <div className="seg">{DEAL_STATUSES.map(([k, l]) => <button type="button" key={k} className={form.status === k ? 'on' : ''} onClick={() => setForm({ ...form, status: k })}>{l}</button>)}</div>
            </div>
            <label className="field">Note to the business<input value={form.review_note} onChange={set('review_note')} placeholder="Shown on their dashboard" /></label>
            <label className="check"><input type="checkbox" checked={!!form.is_indoor} onChange={set('is_indoor')} /><span><b>Indoor activity</b>Tagged Indoor for rainy days</span></label>
            {form.price || form.badge ? (
              <div className="preview-row"><span className="mini-badge big">{form.badge || '—'}<small>{form.badge_sub}</small></span><div><b>{form.title || 'Headline'}</b><span>{form.price ? money(toCents(form.price)) : ''}{form.regular ? ` · was ${money(toCents(form.regular))}` : ''}</span></div></div>
            ) : null}
          </div>
        ) : null}
      </Drawer>
    </>
  );
}

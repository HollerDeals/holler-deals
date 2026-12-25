'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { money, CATEGORY_COLORS } from '@/lib/util';
import { AdminPage, CATEGORIES, Drawer, Empty, Filters, SearchBox, shortDate, useToast } from '@/components/admin';
import { Icon } from '@/components/ui';

const BILLING = { founding_free: 'Founding · free', trial: 'Card on file', active: 'Paying', past_due: 'Payment failed', canceled: 'Canceled', none: 'No billing' };

export default function AdminBusinessesPage() {
  const [adding, setAdding] = useState(false);
  return (
    <AdminPage title="Businesses" sub="Everyone posting deals on Holler"
      actions={<button className="btn btn-orange btn-sm" onClick={() => setAdding(true)}><Icon name="plus" size={16} color="#fff" width={2.4} />Add business</button>}>
      {() => <Businesses adding={adding} setAdding={setAdding} />}
    </AdminPage>
  );
}

function Businesses({ adding, setAdding }) {
  const toast = useToast();
  const router = useRouter();
  const [rows, setRows] = useState(null);
  const [extra, setExtra] = useState({ deals: {}, redeemed: {}, credit: {} });
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [form, setForm] = useState({ name: '', category: 'Attraction', address: '', phone: '', contact_name: '', contact_email: '' });

  const load = useCallback(async () => {
    const [b, d, c, bal] = await Promise.all([
      supabase.from('businesses').select('*').order('created_at', { ascending: false }),
      supabase.from('deals').select('business_id,status,ends_at'),
      supabase.from('claims').select('redeemed_at,deals(business_id)').not('redeemed_at', 'is', null),
      supabase.rpc('credit_balances'),
    ]);
    const deals = {}; const redeemed = {}; const credit = {};
    const now = new Date();
    (d.data || []).forEach((x) => { if (x.status === 'live' && new Date(x.ends_at) > now) deals[x.business_id] = (deals[x.business_id] || 0) + 1; });
    (c.data || []).forEach((x) => { const id = x.deals?.business_id; if (id) redeemed[id] = (redeemed[id] || 0) + 1; });
    (bal.data || []).forEach((x) => { credit[x.business_id] = Number(x.balance_cents); });
    setRows(b.data || []); setExtra({ deals, redeemed, credit });
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (rows || []).filter((b) => (status === 'all' || (status === 'no_plan' ? !b.tier : b.status === status)) && (!term || `${b.name} ${b.address} ${b.contact_name} ${b.contact_email}`.toLowerCase().includes(term)));
  }, [rows, status, q]);
  const count = (s) => (rows || []).filter((b) => b.status === s).length;
  const unpicked = (rows || []).filter((b) => !b.tier).length;

  async function create() {
    if (!form.name.trim()) { toast('Give the business a name', 'error'); return; }
    const { data, error } = await supabase.from('businesses').insert({ ...form, name: form.name.trim(), status: 'active' }).select('id').single();
    if (error) { toast(error.message, 'error'); return; }
    toast('Business added'); setAdding(false);
    router.push(`/admin/businesses/${data.id}`);
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <div className="toolbar">
        <Filters value={status} onChange={setStatus} options={[['all', 'All', rows?.length], ['active', 'Active', count('active')], ['new', 'New', count('new')], ['paused', 'Paused', count('paused')], ['no_plan', 'No plan picked', unpicked]]} />
        <SearchBox value={q} onChange={setQ} placeholder="Search name, address or contact" />
      </div>
      <section className="card flush">
        {rows === null ? <div className="skeleton-block" /> : filtered.length === 0 ? <Empty title="No businesses match">Try another filter, or add one.</Empty> : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Business</th><th>Plan</th><th>Status</th><th className="num">Live deals</th><th className="num">Redeemed</th><th className="num">Credit</th><th>Joined</th></tr></thead>
              <tbody>
                {filtered.map((b) => (
                  <tr key={b.id} className="clickable" onClick={() => router.push(`/admin/businesses/${b.id}`)}>
                    <td>
                      <Link href={`/admin/businesses/${b.id}`} className="cell-biz" onClick={(e) => e.stopPropagation()}>
                        <span className="avatar" style={{ background: CATEGORY_COLORS[b.category] }}>{b.name.slice(0, 1)}</span>
                        <span><b>{b.name}</b><small>{b.category}{b.address ? ` · ${b.address}` : ''}</small></span>
                      </Link>
                    </td>
                    <td>
                      <span className="plan-cell"><b>{b.tier ? b.tier[0].toUpperCase() + b.tier.slice(1) : 'Not picked'}</b><small className={`bill b-${b.billing_status || 'none'}`}>{BILLING[b.billing_status] || b.plan}</small></span>
                    </td>
                    <td><span className={`status s-${b.status}`}>{b.status}</span></td>
                    <td className="num">{extra.deals[b.id] || 0}</td>
                    <td className="num">{extra.redeemed[b.id] || 0}</td>
                    <td className="num">{extra.credit[b.id] ? money(extra.credit[b.id]) : '—'}</td>
                    <td className="muted">{shortDate(b.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Drawer open={adding} title="Add a business" onClose={() => setAdding(false)}
        footer={<><span style={{ flex: 1 }} /><button className="btn btn-ghost btn-sm" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-green btn-sm" onClick={create}>Add business</button></>}>
        <div className="form">
          <p className="sub" style={{ margin: 0 }}>For businesses you sign up in person. They can get their own login later from the Accounts page.</p>
          <label className="field">Business name<input value={form.name} onChange={set('name')} /></label>
          <div className="field">Category<div className="seg">{CATEGORIES.map((c) => <button type="button" key={c} className={form.category === c ? 'on' : ''} onClick={() => setForm({ ...form, category: c })}>{c}</button>)}</div></div>
          <label className="field">Address<input value={form.address} onChange={set('address')} placeholder="Street, city" /></label>
          <div className="fields">
            <label className="field">Phone<input type="tel" value={form.phone} onChange={set('phone')} /></label>
            <label className="field">Contact name<input value={form.contact_name} onChange={set('contact_name')} /></label>
          </div>
          <label className="field">Contact email<input type="email" value={form.contact_email} onChange={set('contact_email')} /></label>
        </div>
      </Drawer>
    </>
  );
}

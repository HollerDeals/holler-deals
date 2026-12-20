'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { formatTime, money } from '@/lib/util';
import { AdminPage, Empty, Filters, SearchBox, useToast } from '@/components/admin';

export default function AdminCouponsPage() {
  return <AdminPage title="Coupons" sub="Every coupon claimed on Holler">{() => <Coupons />}</AdminPage>;
}

function Coupons() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');

  const load = useCallback(async () => {
    const { data } = await supabase.from('claims')
      .select('id,code,created_at,redeemed_at,deals(title,deal_price_cents,ends_at,businesses(name)),cabin_partners(name)')
      .order('created_at', { ascending: false }).limit(500);
    setRows(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const now = new Date();
  const state = (c) => (c.redeemed_at ? 'redeemed' : new Date(c.deals?.ends_at) < now ? 'expired' : 'open');
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (rows || []).filter((c) => (status === 'all' || state(c) === status) && (!term || `${c.code} ${c.deals?.title} ${c.deals?.businesses?.name} ${c.cabin_partners?.name || ''}`.toLowerCase().includes(term)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, q, status]);
  const count = (s) => (rows || []).filter((c) => state(c) === s).length;

  async function toggle(c) {
    const redeem = !c.redeemed_at;
    if (!window.confirm(redeem ? `Mark ${c.code} as redeemed?` : `Undo the redemption of ${c.code}? The visitor can use it again.`)) return;
    const { error } = await supabase.rpc('admin_set_redeemed', { p_claim_id: c.id, p_redeemed: redeem });
    if (error) { toast(error.message, 'error'); return; }
    toast(redeem ? `${c.code} marked redeemed` : `${c.code} is usable again`); load();
  }
  async function remove(c) {
    if (!window.confirm(`Void coupon ${c.code}? It disappears from the visitor’s phone and frees up a spot on the deal. This can’t be undone.`)) return;
    const { error } = await supabase.from('claims').delete().eq('id', c.id);
    if (error) { toast(error.message, 'error'); return; }
    toast(`${c.code} voided`); load();
  }

  return (
    <>
      <div className="toolbar">
        <Filters value={status} onChange={setStatus} options={[['all', 'All', rows?.length], ['open', 'Ready to use', count('open')], ['redeemed', 'Redeemed', count('redeemed')], ['expired', 'Expired', count('expired')]]} />
        <SearchBox value={q} onChange={setQ} placeholder="Search code, deal or business" />
      </div>
      <section className="card flush">
        {rows === null ? <div className="skeleton-block" /> : filtered.length === 0 ? <Empty title="No coupons match">Claims appear here as visitors use Holler.</Empty> : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Code</th><th>Deal</th><th>Business</th><th>From rental</th><th>Claimed</th><th>Status</th><th /></tr></thead>
              <tbody>
                {filtered.map((c) => {
                  const st = state(c);
                  return (
                    <tr key={c.id}>
                      <td><span className="code-chip lg">{c.code}</span></td>
                      <td><b>{c.deals?.title}</b>{c.deals?.deal_price_cents ? <div className="muted small">{money(c.deals.deal_price_cents)}</div> : null}</td>
                      <td>{c.deals?.businesses?.name}</td>
                      <td className="muted">{c.cabin_partners?.name || '—'}</td>
                      <td className="muted">{formatTime(c.created_at)}</td>
                      <td><span className={`status ${st === 'redeemed' ? 's-active' : st === 'open' ? 's-new' : 's-ended'}`}>{st === 'redeemed' ? `Redeemed ${formatTime(c.redeemed_at)}` : st === 'open' ? 'Ready' : 'Expired'}</span></td>
                      <td className="row-actions">
                        <button className="btn btn-ghost btn-xs" onClick={() => toggle(c)}>{c.redeemed_at ? 'Undo' : 'Redeem'}</button>
                        <button className="btn btn-ghost btn-xs danger" onClick={() => remove(c)}>Void</button>
                      </td>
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

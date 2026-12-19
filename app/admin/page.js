'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { formatTime } from '@/lib/util';
import { BizShell, Loading, useAccount } from '@/components/biz';

export default function Admin() {
  const acct = useAccount({ requireBusiness: false });
  const [data, setData] = useState(null);
  const [partner, setPartner] = useState({ name: '', slug: '', cabins: '' });
  const [msg, setMsg] = useState('');
  const isAdmin = acct.profile?.role === 'admin';

  const load = useCallback(async () => {
    if (!isAdmin) return;
    const [{ data: pending }, { data: businesses }, { data: deals }, { data: claims }, { data: partners }, { data: scans }] = await Promise.all([
      supabase.from('deals').select('*, businesses(name)').eq('status', 'pending_review').order('created_at'),
      supabase.from('businesses').select('*').order('created_at'),
      supabase.from('deals').select('id,business_id,status,ends_at'),
      supabase.from('claims').select('id,deal_id,partner_id,redeemed_at,created_at'),
      supabase.from('cabin_partners').select('*').order('created_at'),
      supabase.from('qr_scans').select('partner_id'),
    ]);
    setData({ pending: pending || [], businesses: businesses || [], deals: deals || [], claims: claims || [], partners: partners || [], scans: scans || [] });
  }, [isAdmin]);

  useEffect(() => { load(); }, [load]);

  async function review(id, approve) {
    const note = approve ? null : window.prompt('What should the business change?') || 'Please update this deal.';
    await supabase.rpc('review_deal', { p_deal_id: id, p_approve: approve, p_note: note });
    load();
  }

  async function addPartner(e) {
    e.preventDefault();
    const slug = (partner.slug || partner.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const { error } = await supabase.from('cabin_partners').insert({ name: partner.name, slug, cabins_count: parseInt(partner.cabins, 10) || 0 });
    if (error) { setMsg(error.message); return; }
    setPartner({ name: '', slug: '', cabins: '' });
    setMsg('');
    load();
  }

  if (acct.loading) return <BizShell admin><Loading /></BizShell>;
  if (!isAdmin) {
    return (
      <BizShell admin>
        <h1>Admins only</h1>
        <p className="sub">This account isn’t an admin. Ask the Holler owner to grant access.</p>
      </BizShell>
    );
  }
  if (!data) return <BizShell admin><Loading /></BizShell>;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const live = data.deals.filter((d) => d.status === 'live' && new Date(d.ends_at) > now);
  const redeemedMonth = data.claims.filter((c) => c.redeemed_at && new Date(c.redeemed_at) >= monthStart);
  const dealBiz = Object.fromEntries(data.deals.map((d) => [d.id, d.business_id]));
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <BizShell admin>
      <div>
        <div style={{ fontSize: 14, color: 'var(--muted)' }}>{now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
        <h1 style={{ marginTop: 4 }}>Holler overview</h1>
      </div>
      <div className="kpis">
        <div className="kpi"><span>Live deals right now</span><b>{live.length}</b></div>
        <div className="kpi"><span>Businesses</span><b>{data.businesses.length}</b></div>
        <div className="kpi"><span>Coupons claimed (all time)</span><b>{data.claims.length}</b></div>
        <div className="kpi"><span>Redeemed this month</span><b>{redeemedMonth.length}</b></div>
      </div>

      <section className="card" style={{ background: 'var(--peach)', border: 0 }}>
        <h2>Deals to review before they go live</h2>
        {data.pending.length === 0 ? <p className="sub" style={{ margin: 0 }}>Nothing waiting. Nice.</p> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.pending.map((d) => (
              <div key={d.id} style={{ background: '#fff', borderRadius: 14, padding: '14px 16px', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <div style={{ flex: '1 1 260px' }}>
                  <div style={{ fontWeight: 700 }}>{d.businesses?.name} · “{d.title}”</div>
                  <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 3 }}>{d.badge} {d.badge_sub} · ends {formatTime(d.ends_at)} · {d.coupon_limit} coupons{d.fine_print ? ` · ${d.fine_print}` : ''}</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => review(d.id, false)}>Ask for changes</button>
                  <button className="btn btn-green btn-sm" onClick={() => review(d.id, true)}>Approve</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Businesses</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Business</th><th>Category</th><th>Plan</th><th style={{ textAlign: 'right' }}>Live deals</th><th style={{ textAlign: 'right' }}>Redeemed (month)</th><th style={{ textAlign: 'right' }}>Status</th></tr></thead>
            <tbody>
              {data.businesses.map((b) => (
                <tr key={b.id}>
                  <td style={{ fontWeight: 600 }}>{b.name}</td>
                  <td>{b.category}</td>
                  <td style={{ textTransform: 'capitalize' }}>{b.plan}</td>
                  <td style={{ textAlign: 'right' }}>{live.filter((d) => d.business_id === b.id).length}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{redeemedMonth.filter((c) => dealBiz[c.deal_id] === b.id).length}</td>
                  <td style={{ textAlign: 'right' }}><span className={`status s-${b.status}`}>{b.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Cabin partners</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Partner</th><th style={{ textAlign: 'right' }}>Cabins</th><th style={{ textAlign: 'right' }}>QR scans</th><th style={{ textAlign: 'right' }}>Coupons claimed</th><th>QR link</th></tr></thead>
            <tbody>
              {data.partners.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td style={{ textAlign: 'right' }}>{p.cabins_count}</td>
                  <td style={{ textAlign: 'right' }}>{data.scans.filter((s) => s.partner_id === p.id).length}</td>
                  <td style={{ textAlign: 'right' }}>{data.claims.filter((c) => c.partner_id === p.id).length}</td>
                  <td style={{ fontSize: 13 }}><code>{`${origin}/welcome?p=${p.slug}`}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form onSubmit={addPartner} className="fields" style={{ marginTop: 16, alignItems: 'end' }}>
          <label className="field">Partner name<input required value={partner.name} onChange={(e) => setPartner({ ...partner, name: e.target.value })} placeholder="Ridgetop Cabin Rentals" /></label>
          <label className="field">Cabins<input inputMode="numeric" value={partner.cabins} onChange={(e) => setPartner({ ...partner, cabins: e.target.value })} /></label>
          <button className="btn btn-green btn-sm" style={{ height: 48 }}>Add partner</button>
        </form>
        {msg ? <div className="error" style={{ marginTop: 10 }}>{msg}</div> : null}
      </section>
    </BizShell>
  );
}

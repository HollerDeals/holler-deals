'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { formatTime } from '@/lib/util';
import { AdminPage, Drawer, Empty, Filters, SearchBox, shortDate, useToast } from '@/components/admin';

const ROLES = [['owner', 'Business owner'], ['staff', 'Counter staff'], ['admin', 'Holler admin']];

export default function AdminAccountsPage() {
  return <AdminPage title="Accounts" sub="Everyone who can sign in">{(acct) => <Accounts me={acct.user?.id} />}</AdminPage>;
}

function Accounts({ me }) {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('all');
  const [edit, setEdit] = useState(null);

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([supabase.rpc('admin_list_accounts'), supabase.from('businesses').select('id,name').order('name')]);
    if (a.error) toast(a.error.message, 'error');
    setRows(a.data || []); setBusinesses(b.data || []);
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (rows || []).filter((r) => (role === 'all' || r.role === role) && (!term || `${r.email} ${r.full_name} ${r.business_name}`.toLowerCase().includes(term)));
  }, [rows, q, role]);

  async function save() {
    if (edit.role !== 'admin' && !edit.business_id && !window.confirm('This account isn’t linked to a business, so it won’t be able to do anything yet. Save anyway?')) return;
    const { error } = await supabase.rpc('admin_update_account', { p_user_id: edit.user_id, p_role: edit.role, p_business_id: edit.role === 'admin' ? null : edit.business_id || null, p_full_name: edit.full_name || null });
    if (error) { toast(error.message, 'error'); return; }
    toast('Account updated'); setEdit(null); load();
  }

  return (
    <>
      <div className="toolbar">
        <Filters value={role} onChange={setRole} options={[['all', 'All', rows?.length], ...ROLES.map(([k, l]) => [k, l, (rows || []).filter((r) => r.role === k).length])]} />
        <SearchBox value={q} onChange={setQ} placeholder="Search email, name or business" />
      </div>
      <section className="card flush">
        {rows === null ? <div className="skeleton-block" /> : filtered.length === 0 ? <Empty title="No accounts match">People appear here after they sign up.</Empty> : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Person</th><th>Role</th><th>Business</th><th>Email confirmed</th><th>Last sign-in</th><th>Joined</th></tr></thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.user_id} className="clickable" onClick={() => setEdit({ ...r })}>
                    <td><div className="cell-biz"><span className="avatar" style={{ background: r.role === 'admin' ? '#D81F5C' : '#6D28D9' }}>{(r.full_name || r.email || '?').slice(0, 1).toUpperCase()}</span><span><b>{r.full_name || '—'}{r.user_id === me ? ' (you)' : ''}</b><small>{r.email}</small></span></div></td>
                    <td><span className={`status ${r.role === 'admin' ? 's-new' : 's-active'}`}>{ROLES.find(([k]) => k === r.role)?.[1] || r.role}</span></td>
                    <td>{r.business_name || <span className="muted">Not linked</span>}</td>
                    <td>{r.confirmed ? 'Yes' : <span className="urgent">Not yet</span>}</td>
                    <td className="muted">{r.last_sign_in_at ? formatTime(r.last_sign_in_at) : 'Never'}</td>
                    <td className="muted">{shortDate(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Drawer open={!!edit} title="Edit account" onClose={() => setEdit(null)}
        footer={<><span style={{ flex: 1 }} /><button className="btn btn-ghost btn-sm" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-green btn-sm" onClick={save}>Save account</button></>}>
        {edit ? (
          <div className="form">
            <div className="info-strip">{edit.email}{edit.confirmed ? '' : ' · email not confirmed yet'}</div>
            <label className="field">Name<input value={edit.full_name || ''} onChange={(e) => setEdit({ ...edit, full_name: e.target.value })} /></label>
            <div className="field">Role
              <div className="seg">{ROLES.map(([k, l]) => <button type="button" key={k} className={edit.role === k ? 'on' : ''} disabled={edit.user_id === me && k !== 'admin'} onClick={() => setEdit({ ...edit, role: k })}>{l}</button>)}</div>
              <small>Owners post deals and see results. Staff use the same tools. Admins run all of Holler.</small>
            </div>
            {edit.role !== 'admin' ? (
              <label className="field">Business
                <select value={edit.business_id || ''} onChange={(e) => setEdit({ ...edit, business_id: e.target.value })}>
                  <option value="">Not linked</option>
                  {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </label>
            ) : null}
            <p className="sub" style={{ margin: 0 }}>Passwords are never visible here. People reset their own from the sign-in page.</p>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}

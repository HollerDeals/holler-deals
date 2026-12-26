'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { AdminPage, CATEGORIES, Drawer, Empty, Filters, SearchBox, slugify, useToast } from '@/components/admin';
import { Icon } from '@/components/ui';
import dynamic from 'next/dynamic';

const TOWNS = ['Pigeon Forge', 'Gatlinburg', 'Sevierville'];
const CAT_LABEL = { Attraction: 'Attractions', Outdoors: 'Outdoors', Show: 'Shows', Restaurant: 'Food & drink', Shop: 'Shopping' };
const SmokiesMap = dynamic(() => import('@/components/smokies-map'), { ssr: false });
const parsePin = (t) => {
  const m = String(t || '').match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
  if (!m) return null;
  const lat = +m[1], lng = +m[2];
  return lat > 35 && lat < 36.3 && lng > -84.2 && lng < -83 ? [lat, lng] : null;
};
const BLANK = { pin: '', name: '', town: 'Pigeon Forge', category: 'Attraction', subcategory: '', address: '', website: '', business_id: '', is_active: true, needs_check: false };

export default function AdminDirectoryPage() {
  const [editing, setEditing] = useState(null);
  return (
    <AdminPage title="Directory" sub="Every place listed on hollerdeals.com/explore"
      actions={<button className="btn btn-orange btn-sm" onClick={() => setEditing('new')}><Icon name="plus" size={16} color="#fff" width={2.4} />Add a place</button>}>
      {() => <Directory editing={editing} setEditing={setEditing} />}
    </AdminPage>
  );
}

function Directory({ editing, setEditing }) {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [biz, setBiz] = useState([]);
  const [q, setQ] = useState('');
  const [view, setView] = useState('all');
  const [form, setForm] = useState(BLANK);
  const [reports, setReports] = useState([]);
  const [claims, setClaims] = useState([]);
  const [views, setViews] = useState({});

  const load = useCallback(async () => {
    const [d, b, rp, cl, pv] = await Promise.all([
      supabase.from('directory').select('*').order('name'),
      supabase.from('businesses').select('id,name').order('name'),
      supabase.from('directory_reports').select('*').eq('status', 'open').order('created_at', { ascending: false }),
      supabase.from('directory_claims').select('id,created_at,directory(name,town,address),businesses(name,address,phone)').eq('status', 'pending').order('created_at'),
      supabase.rpc('admin_place_views', { p_days: 30 }),
    ]);
    setViews(Object.fromEntries((pv.data || []).map((x) => [x.directory_id, Number(x.views)])));
    setRows(d.data || []); setBiz(b.data || []); setReports(rp.data || []); setClaims(cl.data || []);
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (editing === 'new') setForm(BLANK);
    else if (editing) setForm({ ...BLANK, ...Object.fromEntries(Object.entries(editing).map(([k, v]) => [k, v ?? ''])), pin: Number.isFinite(editing.lat) ? `${editing.lat.toFixed(6)}, ${editing.lng.toFixed(6)}` : '' });
  }, [editing]);

  const subs = useMemo(() => [...new Set((rows || []).map((r) => r.subcategory))].sort(), [rows]);
  const reportsFor = (id) => reports.filter((x) => x.directory_id === id);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const out = (rows || []).filter((r) => (view === 'all' || (view === 'prospects' ? !r.business_id && r.is_active && (views[r.id] || 0) > 0 : false) || (view === 'check' ? r.needs_check : view === 'hidden' ? !r.is_active : view === 'linked' ? !!r.business_id : view === 'nomap' ? !Number.isFinite(r.lat) : view === 'reported' ? reportsFor(r.id).length > 0 : r.category === view))
      && (!t || `${r.name} ${r.subcategory} ${r.town} ${r.address || ''}`.toLowerCase().includes(t)));
    return view === 'prospects' ? out.sort((a, b) => (views[b.id] || 0) - (views[a.id] || 0)) : out;
  }, [rows, q, view, reports, views]); // eslint-disable-line react-hooks/exhaustive-deps
  const REASON = { closed: 'Says it’s permanently closed', address: 'Says the address is wrong or it moved', website: 'Says the website is wrong', other: 'Something else' };
  async function resolveReports(id) {
    const { error } = await supabase.from('directory_reports').update({ status: 'resolved', resolved_at: new Date().toISOString() }).eq('directory_id', id).eq('status', 'open');
    if (error) { toast(error.message, 'error'); return false; }
    setReports((all) => all.filter((x) => x.directory_id !== id));
    return true;
  }
  async function decide(c, approve) {
    const { error } = await supabase.rpc('admin_decide_claim', { p_id: c.id, p_approve: approve });
    if (error) { toast(error.message, 'error'); return; }
    toast(approve ? `${c.directory?.name} is now linked to ${c.businesses?.name}` : 'Claim declined');
    load();
  }
  const count = (fn) => (rows || []).filter(fn).length;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const pin = parsePin(form.pin);
  async function save() {
    if (!form.name.trim() || !form.subcategory.trim()) { toast('Give the place a name and a type', 'error'); return; }
    if (form.pin.trim() && !pin) { toast('Map pin should look like 35.7987, -83.5629', 'error'); return; }
    const row = { name: form.name.trim(), town: form.town, category: form.category, subcategory: form.subcategory.trim(), address: form.address.trim() || null,
      website: form.website.trim().replace(/^https?:\/\//, '').replace(/\/$/, '') || null, business_id: form.business_id || null,
      is_active: !!form.is_active, needs_check: !!form.needs_check, ...(form.needs_check ? {} : { verified_at: new Date().toISOString() }),
      lat: pin ? pin[0] : null, lng: pin ? pin[1] : null, geo_quality: pin ? (editing !== 'new' && editing.lat === pin[0] && editing.lng === pin[1] ? editing.geo_quality : 'admin') : null, updated_at: new Date().toISOString() };
    const res = editing === 'new'
      ? await supabase.from('directory').insert({ ...row, slug: `${slugify(row.name)}-${Date.now().toString(36).slice(-4)}`, source: 'Admin' })
      : await supabase.from('directory').update(row).eq('id', editing.id);
    if (res.error) { toast(res.error.message, 'error'); return; }
    if (editing !== 'new' && !form.needs_check && reportsFor(editing.id).length) await resolveReports(editing.id);
    toast(editing === 'new' ? 'Place added' : 'Place saved'); setEditing(null); load();
  }
  async function remove() {
    if (!window.confirm(`Delete ${editing.name} from the directory? To keep it but stop showing it, untick Show on the site instead.`)) return;
    const { error } = await supabase.from('directory').delete().eq('id', editing.id);
    if (error) { toast(error.message, 'error'); return; }
    toast('Place deleted'); setEditing(null); load();
  }

  return (
    <>
      {claims.length ? (
        <section className="card claims-card">
          <div className="card-head"><h2>Listing claims to confirm <span className="count-pill">{claims.length}</span></h2></div>
          <p className="sub" style={{ margin: '0 0 10px' }}>These owners signed up from a place page. Confirm the business matches the listing, then link them so their deals show on that place.</p>
          <ul className="claims">
            {claims.map((c) => (
              <li key={c.id}>
                <div><b>{c.businesses?.name}</b><small>{c.businesses?.address || 'No address'}{c.businesses?.phone ? ` · ${c.businesses.phone}` : ''}</small></div>
                <span className="claim-arrow" aria-hidden="true">→</span>
                <div><b>{c.directory?.name}</b><small>{c.directory?.address || ''}{c.directory?.town ? ` · ${c.directory.town}` : ''}</small></div>
                <div className="claim-acts">
                  <button className="btn btn-green btn-sm" onClick={() => decide(c, true)}>Link them</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => decide(c, false)}>Not a match</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="toolbar">
        <Filters value={view} onChange={setView} options={[
          ['all', 'All', rows?.length],
          ['prospects', 'Most viewed, not on Holler', count((r) => !r.business_id && r.is_active && (views[r.id] || 0) > 0)],
          ...CATEGORIES.map((c) => [c, CAT_LABEL[c], count((r) => r.category === c)]),
          ['reported', 'Reported', new Set(reports.map((x) => x.directory_id)).size],
          ['check', 'To check', count((r) => r.needs_check)],
          ['linked', 'On Holler', count((r) => r.business_id)],
          ['hidden', 'Hidden', count((r) => !r.is_active)],
          ['nomap', 'Not on map', count((r) => !Number.isFinite(r.lat))],
        ]} />
        <SearchBox value={q} onChange={setQ} placeholder="Search name, type, town" />
      </div>
      <section className="card flush">
        {rows === null ? <div className="skeleton-block" /> : list.length === 0 ? <Empty title="Nothing here">Try another filter or search.</Empty> : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Place</th><th>Type</th><th>Town</th><th className="num">Views (30 days)</th><th>Website</th><th>Status</th></tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id} className="clickable" onClick={() => setEditing(r)}>
                    <td><div className="cell-biz"><span><b>{r.name}</b><small>{r.address || 'No address yet'}</small></span></div></td>
                    <td>{r.subcategory}<small style={{ display: 'block', color: 'var(--muted)' }}>{CAT_LABEL[r.category]}</small></td>
                    <td>{r.town}</td>
                    <td className="num">{views[r.id] || '—'}</td>
                    <td>{r.website || '—'}</td>
                    <td>
                      {reportsFor(r.id).length ? <span className="status s-report" style={{ marginRight: 6 }}>{reportsFor(r.id).length} {reportsFor(r.id).length === 1 ? 'report' : 'reports'}</span> : null}
                      {!r.is_active ? <span className="status s-ended">Hidden</span> : r.business_id ? <span className="status s-live">On Holler</span> : r.needs_check ? <span className="status s-pending_review">Check it’s open</span> : <span className="status s-draft">Listed</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Drawer open={!!editing} title={editing === 'new' ? 'Add a place' : 'Edit place'} onClose={() => setEditing(null)}
        footer={<>{editing && editing !== 'new' ? <button className="btn btn-ghost btn-sm danger" onClick={remove}>Delete</button> : null}<span style={{ flex: 1 }} /><button className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>Cancel</button><button className="btn btn-green btn-sm" onClick={save}>Save place</button></>}>
        <div className="form">
          {editing && editing !== 'new' && reportsFor(editing.id).length ? (
            <div className="rep-admin">
              <b>Visitors reported a problem</b>
              {reportsFor(editing.id).map((x) => (
                <div key={x.id} className="rep-item"><span>{REASON[x.reason] || x.reason}</span>{x.note ? <q>{x.note}</q> : null}<small>{new Date(x.created_at).toLocaleDateString()}</small></div>
              ))}
              <small>Fix the listing (or hide it if it closed), untick “Needs checking” and save. That clears these reports.</small>
              <button type="button" className="linkbtn" onClick={() => resolveReports(editing.id).then((ok) => ok && toast('Reports cleared'))}>Clear without changes</button>
            </div>
          ) : null}
          <label className="field">Name<input value={form.name} onChange={set('name')} /></label>
          <div className="fields">
            <label className="field">Town<select value={form.town} onChange={set('town')}>{TOWNS.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="field">Category<select value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c} value={c}>{CAT_LABEL[c]}</option>)}</select></label>
          </div>
          <label className="field">Type<input list="dir-subs" value={form.subcategory} onChange={set('subcategory')} placeholder="Mini golf" /><small>Pick one from the list, or type a new type</small></label>
          <datalist id="dir-subs">{subs.map((s) => <option key={s} value={s} />)}</datalist>
          <label className="field">Street address<input value={form.address} onChange={set('address')} placeholder="2134 Parkway" /></label>
          <label className="field">Map pin<input value={form.pin} onChange={set('pin')} placeholder="35.7987, -83.5629" inputMode="decimal" />
            <small>On Google Maps, right-click the spot and click the numbers to copy them, then paste here. <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${form.name} ${form.address} ${form.town} TN`)}`} target="_blank" rel="noopener noreferrer">Open in Google Maps</a></small></label>
          {pin ? <SmokiesMap compact height={180} places={[{ id: 'x', name: form.name, category: form.category, lat: pin[0], lng: pin[1] }]} /> : null}
          <label className="field">Website<input value={form.website} onChange={set('website')} placeholder="example.com" /></label>
          <label className="field">Holler business account<select value={form.business_id} onChange={set('business_id')}>
            <option value="">Not on Holler yet</option>{biz.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
            <small>Link it once they sign up, and their live deals show on the listing</small></label>
          <label className="check"><input type="checkbox" checked={!!form.is_active} onChange={set('is_active')} /><span><b>Show on the site</b>Untick to hide it without deleting</span></label>
          <label className="check"><input type="checkbox" checked={!!form.needs_check} onChange={set('needs_check')} /><span><b>Needs checking</b>Came from an older source; confirm it’s still open</span></label>
        </div>
      </Drawer>
    </>
  );
}

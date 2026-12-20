'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { supabase } from '@/lib/supabase';
import { AdminPage, Drawer, Empty, Filters, shortDate, slugify, useToast } from '@/components/admin';
import { Icon } from '@/components/ui';

const SITE = 'https://hollerdeals.com';
const BLANK = { name: '', slug: '', cabins_count: '', share_pct: 10, contact_name: '', contact_email: '', phone: '', admin_notes: '', is_active: true };

export default function AdminPartnersPage() {
  const [editing, setEditing] = useState(null);
  return (
    <AdminPage title="Rental partners" sub="Cabins, condos and rentals with Holler QR signs"
      actions={<button className="btn btn-orange btn-sm" onClick={() => setEditing('new')}><Icon name="plus" size={16} color="#fff" width={2.4} />Add partner</button>}>
      {() => <Partners editing={editing} setEditing={setEditing} />}
    </AdminPage>
  );
}

function Partners({ editing, setEditing }) {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [scans, setScans] = useState({});
  const [claims, setClaims] = useState({});
  const [leads, setLeads] = useState([]);
  const [tab, setTab] = useState('partners');
  const [form, setForm] = useState(BLANK);
  const [qr, setQr] = useState(null);

  const load = useCallback(async () => {
    const [p, s, c, l] = await Promise.all([
      supabase.from('cabin_partners').select('*').order('created_at', { ascending: false }),
      supabase.from('qr_scans').select('partner_id'),
      supabase.from('claims').select('partner_id,redeemed_at').not('partner_id', 'is', null),
      supabase.from('partner_leads').select('*').order('created_at', { ascending: false }),
    ]);
    const sc = {}; (s.data || []).forEach((r) => { sc[r.partner_id] = (sc[r.partner_id] || 0) + 1; });
    const cl = {}; (c.data || []).forEach((r) => { cl[r.partner_id] ??= { claimed: 0, redeemed: 0 }; cl[r.partner_id].claimed++; if (r.redeemed_at) cl[r.partner_id].redeemed++; });
    setRows(p.data || []); setScans(sc); setClaims(cl); setLeads(l.data || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (editing === 'new') setForm(BLANK);
    else if (editing) setForm({ ...BLANK, ...Object.fromEntries(Object.entries(editing).map(([k, v]) => [k, v ?? ''])) });
  }, [editing]);

  async function save() {
    const slug = slugify(form.slug || form.name);
    if (!form.name.trim() || !slug) { toast('Give the partner a name', 'error'); return; }
    const row = { name: form.name.trim(), slug, cabins_count: parseInt(form.cabins_count, 10) || 0, share_pct: parseFloat(form.share_pct) || 0, contact_name: form.contact_name || null, contact_email: form.contact_email || null, phone: form.phone || null, admin_notes: form.admin_notes || null, is_active: !!form.is_active };
    const res = editing === 'new' ? await supabase.from('cabin_partners').insert(row) : await supabase.from('cabin_partners').update(row).eq('id', editing.id);
    if (res.error) { toast(res.error.message.includes('duplicate') ? 'That link name is already used by another partner' : res.error.message, 'error'); return; }
    toast(editing === 'new' ? 'Partner added' : 'Partner saved'); setEditing(null); load();
  }

  async function remove() {
    if (!window.confirm(`Delete ${editing.name}? Their QR signs will stop crediting them, and their scan history is deleted. This can’t be undone.`)) return;
    const { error } = await supabase.from('cabin_partners').delete().eq('id', editing.id);
    if (error) { toast(error.message, 'error'); return; }
    toast('Partner deleted'); setEditing(null); load();
  }

  async function setLead(l, status) {
    const { error } = await supabase.from('partner_leads').update({ status }).eq('id', l.id);
    if (error) { toast(error.message, 'error'); return; }
    load();
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const newLeads = leads.filter((l) => l.status === 'new').length;

  return (
    <>
      <div className="toolbar">
        <Filters value={tab} onChange={setTab} options={[['partners', 'Partners', rows?.length], ['leads', 'Interest form', newLeads ? `${newLeads} new` : leads.length]]} />
      </div>

      {tab === 'partners' ? (
        <section className="card flush">
          {rows === null ? <div className="skeleton-block" /> : rows.length === 0 ? <Empty title="No partners yet">Add a rental company to create their QR code.</Empty> : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead><tr><th>Partner</th><th className="num">Rentals</th><th className="num">QR scans</th><th className="num">Coupons claimed</th><th className="num">Redeemed</th><th>QR code</th></tr></thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.id} className="clickable" onClick={() => setEditing(p)}>
                      <td><div className="cell-biz"><span className="avatar" style={{ background: p.is_active ? '#2F6F7E' : '#8A938D' }}>{p.name.slice(0, 1)}</span><span><b>{p.name}</b><small>{p.is_active ? `hollerdeals.com/welcome?p=${p.slug}` : 'Inactive'}</small></span></div></td>
                      <td className="num">{p.cabins_count}</td>
                      <td className="num">{scans[p.id] || 0}</td>
                      <td className="num">{claims[p.id]?.claimed || 0}</td>
                      <td className="num">{claims[p.id]?.redeemed || 0}</td>
                      <td onClick={(e) => e.stopPropagation()}><button className="btn btn-ghost btn-sm" onClick={() => setQr(p)}><Icon name="scan" size={16} />QR &amp; signs</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="card flush">
          {leads.length === 0 ? <Empty title="No sign-ups yet">Rental managers who fill out the form at hollerdeals.com/partners show up here.</Empty> : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead><tr><th>Contact</th><th>Company</th><th className="num">Rentals</th><th>Message</th><th>Received</th><th>Status</th></tr></thead>
                <tbody>
                  {leads.map((l) => (
                    <tr key={l.id}>
                      <td><b>{l.name}</b><div className="muted small"><a href={`mailto:${l.email}`}>{l.email}</a>{l.phone ? ` · ${l.phone}` : ''}</div></td>
                      <td>{l.company || '—'}</td>
                      <td className="num">{l.properties_count ?? '—'}</td>
                      <td className="muted small" style={{ maxWidth: 280 }}>{l.message || '—'}</td>
                      <td className="muted">{shortDate(l.created_at)}</td>
                      <td>
                        <select className="mini-select" value={l.status} onChange={(e) => setLead(l, e.target.value)}>
                          <option value="new">New</option><option value="contacted">Contacted</option><option value="partner">Became partner</option><option value="declined">Not a fit</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <Drawer open={!!editing} title={editing === 'new' ? 'Add a rental partner' : 'Edit partner'} onClose={() => setEditing(null)}
        footer={<>{editing && editing !== 'new' ? <button className="btn btn-ghost btn-sm danger" onClick={remove}>Delete</button> : null}<span style={{ flex: 1 }} /><button className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>Cancel</button><button className="btn btn-green btn-sm" onClick={save}>Save partner</button></>}>
        <div className="form">
          <label className="field">Company name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: editing === 'new' ? slugify(e.target.value) : form.slug })} placeholder="Ridgetop Cabin Rentals" /></label>
          <label className="field">Link name<input value={form.slug} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} /><small>Their QR opens hollerdeals.com/welcome?p={form.slug || '…'}. Changing it breaks signs already printed.</small></label>
          <div className="fields">
            <label className="field">Rentals managed<input inputMode="numeric" value={form.cabins_count} onChange={set('cabins_count')} /></label>
            <label className="field">Revenue share (%)<input inputMode="decimal" value={form.share_pct} onChange={set('share_pct')} /><small>For your records</small></label>
          </div>
          <div className="fields">
            <label className="field">Contact name<input value={form.contact_name} onChange={set('contact_name')} /></label>
            <label className="field">Phone<input type="tel" value={form.phone} onChange={set('phone')} /></label>
          </div>
          <label className="field">Contact email<input type="email" value={form.contact_email} onChange={set('contact_email')} /></label>
          <label className="field">Private notes<textarea value={form.admin_notes} onChange={set('admin_notes')} /></label>
          <label className="check"><input type="checkbox" checked={!!form.is_active} onChange={set('is_active')} /><span><b>Active</b>Scans from their signs are credited to them</span></label>
        </div>
      </Drawer>

      <QrDrawer partner={qr} onClose={() => setQr(null)} toast={toast} />
    </>
  );
}

function QrDrawer({ partner, onClose, toast }) {
  const [png, setPng] = useState('');
  const url = partner ? `${SITE}/welcome?p=${partner.slug}` : '';
  useEffect(() => {
    if (!partner) return;
    QRCode.toDataURL(url, { margin: 2, width: 1200, errorCorrectionLevel: 'M', color: { dark: '#15231B', light: '#ffffff' } }).then(setPng);
  }, [partner, url]);

  async function downloadSvg() {
    const svg = await QRCode.toString(url, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#15231B', light: '#ffffff' } });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    a.download = `holler-qr-${partner.slug}.svg`; a.click();
  }

  return (
    <Drawer open={!!partner} title={partner ? `QR code · ${partner.name}` : ''} onClose={onClose}>
      {partner ? (
        <div className="form">
          <div className="qr-preview">{png ? <img src={png} alt={`QR code for ${partner.name}`} /> : <div className="sk" style={{ width: 260, height: 260 }} />}</div>
          <div className="copy-row"><code>{url}</code><button className="btn btn-ghost btn-sm" onClick={() => { navigator.clipboard.writeText(url); toast('Link copied'); }}>Copy</button></div>
          <div className="fields">
            <a className="btn btn-green btn-sm" href={png} download={`holler-qr-${partner.slug}.png`}>Download PNG</a>
            <button className="btn btn-ghost btn-sm" onClick={downloadSvg}>Download SVG for printers</button>
          </div>
          <div className="sign-links">
            <b>Ready-to-print signs with this QR code</b>
            <Link className="sign-link" href={`/admin/partners/print?p=${partner.slug}&style=tent`} target="_blank"><Icon name="grid" size={18} />Tabletop tent card <small>Letter paper, fold in half</small></Link>
            <Link className="sign-link" href={`/admin/partners/print?p=${partner.slug}&style=card`} target="_blank"><Icon name="grid" size={18} />Fridge or wall card <small>Two 5×7 cards per page</small></Link>
            <Link className="sign-link" href={`/admin/partners/print?p=${partner.slug}&style=poster`} target="_blank"><Icon name="grid" size={18} />Welcome poster <small>Full letter page, for frames</small></Link>
          </div>
          <p className="sub" style={{ margin: 0 }}>Scans of this code are counted for {partner.name}, and coupons their guests claim are credited to them.</p>
        </div>
      ) : null}
    </Drawer>
  );
}

'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { supabase } from '@/lib/supabase';
import { formatTime } from '@/lib/util';
import { BizShell, Loading, useAccount } from '@/components/biz';
import Link from 'next/link';
import { Icon } from '@/components/ui';

const randomPin = () => String(Math.floor(1000 + Math.random() * 9000));

export default function Staff() {
  const acct = useAccount();
  const [staff, setStaff] = useState(null);
  const [link, setLink] = useState('');
  const [qr, setQr] = useState('');
  const [name, setName] = useState('');
  const [pin, setPin] = useState(randomPin);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [justAdded, setJustAdded] = useState(null);
  const [editing, setEditing] = useState(null);
  const [newPin, setNewPin] = useState('');
  const [copied, setCopied] = useState(false);

  async function load(newLink = false) {
    const [{ data: s }, { data: tok, error }] = await Promise.all([
      supabase.rpc('my_staff'),
      supabase.rpc('my_staff_link', { p_new: newLink }),
    ]);
    setStaff(s || []);
    if (tok && !error) {
      const url = `${window.location.origin}/staff/${tok}`;
      setLink(url);
      setQr(await QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: '#15231B', light: '#FFFFFF' } }));
    }
  }

  useEffect(() => { if (!acct.loading && acct.business) load(); }, [acct.loading, acct.business]);

  if (acct.loading) return <BizShell><Loading /></BizShell>;

  async function add(e) {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    const { error } = await supabase.rpc('add_staff', { p_name: name, p_pin: pin });
    setBusy(false);
    if (error) { setMsg({ type: 'error', text: error.message }); return; }
    setJustAdded({ name: name.trim(), pin });
    setName('');
    setPin(randomPin());
    load();
  }

  async function savePin(id) {
    setMsg(null);
    const { error } = await supabase.rpc('set_staff_pin', { p_id: id, p_pin: newPin });
    if (error) { setMsg({ type: 'error', text: error.message }); return; }
    const who = staff.find((s) => s.id === id)?.name;
    setJustAdded({ name: who, pin: newPin, changed: true });
    setEditing(null);
    setNewPin('');
  }

  async function remove(s) {
    if (!window.confirm(`Remove ${s.name}? Their PIN stops working right away. Past redemptions keep their name.`)) return;
    await supabase.rpc('remove_staff', { p_id: s.id });
    load();
  }

  async function newLink() {
    if (!window.confirm('Make a new staff link? The old link stops working, so every staff phone will need the new one.')) return;
    await load(true);
    setMsg({ type: 'success', text: 'New staff link ready. Share it with your team.' });
  }

  async function copy() {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
  }

  const smsBody = encodeURIComponent(`Holler staff link for ${acct.business?.name || 'our shop'}: ${link} (open it, then enter your PIN to redeem coupons)`);

  return (
    <BizShell business={acct.business}>
      <div className="staff-page">
        <div>
          <h1>Staff</h1>
          <p className="sub">Give each employee a PIN so they can redeem coupons on any phone or tablet. Staff can only redeem: they can’t see your results, change deals or touch billing.</p>
        </div>

        {msg ? <div className={msg.type}>{msg.text}</div> : null}

        {justAdded ? (
          <div className="card staff-added">
            <Icon name="check" width={2.6} />
            <div>
              <b>{justAdded.changed ? `${justAdded.name}’s new PIN is ${justAdded.pin}` : `${justAdded.name} is set up with PIN ${justAdded.pin}`}</b>
              <span>Tell them in person. For their safety, Holler won’t show this PIN again.</span>
            </div>
            <button className="linkbtn" onClick={() => setJustAdded(null)}>Done</button>
          </div>
        ) : null}

        <div className="staff-grid">
          <section className="card staff-list">
            <h2>Your team</h2>
            {staff === null ? <Loading /> : staff.length === 0 ? (
              <p className="sub">No staff yet. Add your first employee below.</p>
            ) : (
              <ul>
                {staff.map((s) => (
                  <li key={s.id}>
                    <span className="staff-av" aria-hidden="true">{s.name.slice(0, 1).toUpperCase()}</span>
                    <div className="staff-who">
                      <b><Link href={`/business/redemptions?who=${s.id}`} className="staff-name-link">{s.name}</Link></b>
                      <small>{Number(s.redemptions)} {Number(s.redemptions) === 1 ? 'coupon' : 'coupons'} redeemed{s.last_used_at ? ` · last used ${formatTime(s.last_used_at)}` : ' · not used yet'}</small>
                    </div>
                    {editing === s.id ? (
                      <span className="staff-edit">
                        <input className="pin-input" value={newPin} inputMode="numeric" maxLength={6} placeholder="New PIN" aria-label={`New PIN for ${s.name}`} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} />
                        <button className="btn btn-green btn-sm" disabled={newPin.length < 4} onClick={() => savePin(s.id)}>Save</button>
                        <button className="linkbtn" onClick={() => { setEditing(null); setNewPin(''); }}>Cancel</button>
                      </span>
                    ) : (
                      <span className="staff-actions">
                        <button className="linkbtn" onClick={() => { setEditing(s.id); setNewPin(randomPin()); }}>Change PIN</button>
                        <button className="linkbtn danger" onClick={() => remove(s)}>Remove</button>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <form className="staff-add" onSubmit={add}>
              <h3>Add an employee</h3>
              <div className="staff-add-row">
                <label className="field">First name
                  <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Kayla" autoComplete="off" />
                </label>
                <label className="field">PIN (4 to 6 digits)
                  <input className="pin-input" value={pin} inputMode="numeric" maxLength={6} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} autoComplete="off" />
                </label>
                <button className="btn btn-green" disabled={busy || !name.trim() || pin.length < 4}>{busy ? 'Adding…' : 'Add'}</button>
              </div>
            </form>
          </section>

          <section className="card staff-link">
            <h2>Staff redeem link</h2>
            <p className="sub">Open this once on each phone or tablet at your counter, then bookmark it or add it to the home screen. Staff enter their PIN to start.</p>
            {qr ? <img src={qr} alt="QR code for your staff redeem link" width={180} height={180} className="staff-qr" /> : null}
            <div className="staff-url">{link || '…'}</div>
            <div className="staff-link-actions">
              <button className="btn btn-green btn-sm" onClick={copy} disabled={!link}>{copied ? 'Copied' : 'Copy link'}</button>
              <a className="btn btn-ghost btn-sm" href={`sms:?&body=${smsBody}`}>Text it</a>
            </div>
            <p className="staff-note">Keep this link inside your team. If it gets out, or someone leaves on bad terms, make a new one.</p>
            <button className="linkbtn danger" onClick={newLink}>Make a new link</button>
          </section>
        </div>
      </div>
    </BizShell>
  );
}

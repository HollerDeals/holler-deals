'use client';
// Business profile: the details visitors see on your listing and deals.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { BizShell, Loading, useAccount } from '@/components/biz';
import { PhotoPicker } from '@/components/photo-picker';
import { GalleryPicker } from '@/components/gallery-picker';

const FIELDS = ['name', 'address', 'phone', 'website', 'description'];

export default function Profile() {
  const acct = useAccount();
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  if (acct.loading || !form) return <BizShell><Loading /></BizShell>;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setMsg(null);
    if (!form.name.trim()) { setMsg({ type: 'error', text: 'Your business needs a name.' }); return; }
    let website = form.website.trim();
    if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;
    setBusy(true);
    const { error } = await supabase.from('businesses').update({
      name: form.name.trim(), address: form.address.trim() || null, phone: form.phone.trim() || null,
      website: website || null, description: form.description.trim() || null,
    }).eq('id', acct.business.id);
    setBusy(false);
    if (error) { setMsg({ type: 'error', text: error.message }); return; }
    setForm({ ...form, website });
    setMsg({ type: 'success', text: 'Saved. Visitors see the changes right away.' });
  }

  const left = 280 - form.description.length;

  return (
    <BizShell business={acct.business}>
      <form className="profile-page" onSubmit={save}>
        <div>
          <h1>Business profile</h1>
          <p className="sub">What visitors see on your deals. A clear description and phone number build trust and bring in more claims.</p>
        </div>
        {msg ? <div className={msg.type}>{msg.text}</div> : null}
        <PhotoPicker businessId={acct.business.id} current={acct.business.photo_path} onMessage={setMsg} />
        <GalleryPicker businessId={acct.business.id} current={acct.business.gallery} onMessage={setMsg} />
        <section className="card form">
          <label className="field">Business name<input value={form.name} onChange={set('name')} maxLength={80} /></label>
          <label className="field">Address<input value={form.address} onChange={set('address')} placeholder="2530 Parkway, Pigeon Forge, TN" /><small>Used for directions from every coupon</small></label>
          <div className="fields">
            <label className="field">Phone<input type="tel" value={form.phone} onChange={set('phone')} placeholder="(865) 555-0123" /></label>
            <label className="field">Website<input value={form.website} onChange={set('website')} placeholder="yourbusiness.com" /></label>
          </div>
          <label className="field">Short description
            <textarea value={form.description} onChange={set('description')} maxLength={280} rows={4} placeholder="Family-run go-kart track with three tracks and a kiddie track. Open late in summer." />
            <small>{left} characters left. Say what you are, who it’s great for, and one thing visitors love.</small>
          </label>
          <div className="profile-actions">
            <Link href="/business" className="btn btn-ghost btn-sm">Back to dashboard</Link>
            <button className="btn btn-green btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
          </div>
        </section>
        <p className="plan-help">Need to change your category or add another location? Email <a href="mailto:support@hollerdeals.com">support@hollerdeals.com</a>.</p>
      </form>
    </BizShell>
  );
}

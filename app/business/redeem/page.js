'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { money, formatTime } from '@/lib/util';
import { BizShell, Loading, useAccount } from '@/components/biz';
import Link from 'next/link';
import { Icon } from '@/components/ui';

export default function Redeem() {
  const acct = useAccount();
  const [code, setCode] = useState('');
  const [found, setFound] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  if (acct.loading) return <BizShell><Loading /></BizShell>;

  async function lookup(e) {
    e?.preventDefault();
    setMsg(null);
    setFound(null);
    if (code.trim().length < 4) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('lookup_coupon', { p_code: code });
    setBusy(false);
    if (error || !data?.length) { setMsg({ type: 'error', text: 'No coupon with that code for your business.' }); return; }
    setFound(data[0]);
  }

  async function redeem() {
    setBusy(true);
    const { error } = await supabase.rpc('redeem_coupon', { p_code: found.code });
    setBusy(false);
    if (error) { setMsg({ type: 'error', text: error.message }); return; }
    setMsg({ type: 'success', text: `Redeemed ${found.code}. Charge ${money(found.deal_price_cents) || 'the deal price'}.` });
    setFound(null);
    setCode('');
  }

  return (
    <BizShell business={acct.business}>
      <div style={{ maxWidth: 520, width: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <h1>Redeem a coupon</h1>
          <p className="sub">Type the 4-character code from the visitor’s phone.</p>
        </div>
        <form className="card form" onSubmit={lookup}>
          <label className="field">Coupon code
            <input className="code-input" value={code} maxLength={4} autoCapitalize="characters" autoComplete="off" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="7K2Q" />
          </label>
          <button className="btn btn-green" disabled={busy || code.length < 4}>{busy && !found ? 'Checking…' : 'Check code'}</button>
        </form>
        {msg ? <div className={msg.type}>{msg.text}</div> : null}
        <Link href="/business/redemptions" className="linkbtn" style={{ alignSelf: 'flex-start' }}>See who redeemed what →</Link>
        {found ? (
          <div className="card" style={{ border: `2px solid ${found.is_valid ? 'var(--green)' : '#9B1C1C'}`, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '12px 16px', background: found.is_valid ? 'var(--mint)' : '#FDE8E8', color: found.is_valid ? 'var(--green)' : '#9B1C1C', fontWeight: 700, display: 'flex', gap: 10, alignItems: 'center' }}>
              <Icon name={found.is_valid ? 'check' : 'shield'} width={2.6} />
              {found.is_valid ? 'Valid coupon' : found.redeemed_at ? `Already used ${formatTime(found.redeemed_at)}` : 'This coupon has expired'}
            </div>
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 22 }}>{found.title}</div>
              {found.deal_price_cents !== null ? <div className="row"><span style={{ color: 'var(--muted)' }}>Charge the visitor</span><b style={{ fontSize: 18 }}>{money(found.deal_price_cents)}</b></div> : null}
              <div className="row"><span style={{ color: 'var(--muted)' }}>Claimed</span><b>{formatTime(found.claimed_at)}</b></div>
              <div className="row"><span style={{ color: 'var(--muted)' }}>Expires</span><b>{formatTime(found.ends_at)}</b></div>
              {found.is_valid ? <button className="btn btn-green" onClick={redeem} disabled={busy}>{busy ? 'Saving…' : 'Mark as redeemed'}</button> : null}
            </div>
          </div>
        ) : null}
      </div>
    </BizShell>
  );
}

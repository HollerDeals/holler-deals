'use client';
// The counter screen for staff: open the shop's staff link, enter your PIN, redeem coupons. No account needed.
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { money, formatTime } from '@/lib/util';
import { Icon, LogoMark } from '@/components/ui';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'];

export default function StaffRedeem() {
  const { token } = useParams();
  const store = `holler_staff_${token}`;
  const [pin, setPin] = useState('');
  const [who, setWho] = useState(null); // { staff_name, business_name }
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [found, setFound] = useState(null);
  const [done, setDone] = useState(null);

  // Stay signed in for this browser tab only.
  useEffect(() => {
    let saved = '';
    try { saved = sessionStorage.getItem(store) || ''; } catch { /* private mode */ }
    if (saved) check(saved, true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function check(p, quiet = false) {
    setBusy(true);
    setErr('');
    const { data, error } = await supabase.rpc('staff_check', { p_token: token, p_pin: p });
    setBusy(false);
    if (error || !data?.ok) {
      if (!quiet) setErr(data?.error || 'Something went wrong. Try again.');
      setPin('');
      try { sessionStorage.removeItem(store); } catch { /* ignore */ }
      return;
    }
    try { sessionStorage.setItem(store, p); } catch { /* ignore */ }
    setPin(p);
    setWho(data);
  }

  function press(k) {
    if (busy) return;
    setErr('');
    if (k === 'clear') { setPin(''); return; }
    if (k === 'back') { setPin((p) => p.slice(0, -1)); return; }
    setPin((p) => (p.length < 6 ? p + k : p));
  }

  function signOut() {
    try { sessionStorage.removeItem(store); } catch { /* ignore */ }
    setWho(null); setPin(''); setCode(''); setFound(null); setDone(null); setErr('');
  }

  async function lookup(e) {
    e?.preventDefault();
    setErr(''); setFound(null); setDone(null);
    if (code.length < 4) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('staff_lookup', { p_token: token, p_pin: pin, p_code: code });
    setBusy(false);
    if (error || !data?.ok) { setErr(data?.error || 'Something went wrong. Try again.'); if (data?.pin) signOut(); return; }
    setFound(data.coupon);
  }

  async function redeem() {
    setBusy(true);
    const { data, error } = await supabase.rpc('staff_redeem', { p_token: token, p_pin: pin, p_code: found.code });
    setBusy(false);
    if (error || !data?.ok) { setErr(data?.error || 'Something went wrong. Try again.'); return; }
    setDone({ code: found.code, price: found.deal_price_cents });
    setFound(null);
    setCode('');
  }

  return (
    <div className="staff-screen">
      <header className="staff-top">
        <span className="logo"><LogoMark size={30} /><span className="wordmark">Holler</span><small>Staff</small></span>
        {who ? <button className="staff-out" onClick={signOut}>{who.staff_name} · Switch</button> : null}
      </header>

      {!who ? (
        <main className="staff-card pin-card">
          <h1>Enter your PIN</h1>
          <p>Your manager gave you a 4 to 6 digit PIN.</p>
          <div className="pin-dots" aria-live="polite" aria-label={`${pin.length} digits entered`}>
            {Array.from({ length: Math.max(4, pin.length) }, (_, i) => <span key={i} className={i < pin.length ? 'on' : ''} />)}
          </div>
          {err ? <div className="staff-err" role="alert">{err}</div> : null}
          <div className="keypad">
            {KEYS.map((k) => (
              <button key={k} type="button" className={`key ${k.length > 1 ? 'key-fn' : ''}`} onClick={() => press(k)} aria-label={k === 'back' ? 'Delete' : k === 'clear' ? 'Clear' : k}>
                {k === 'back' ? '⌫' : k === 'clear' ? 'Clear' : k}
              </button>
            ))}
          </div>
          <button className="btn btn-hot staff-go" disabled={busy || pin.length < 4} onClick={() => check(pin)}>{busy ? 'Checking…' : 'Start redeeming'}</button>
        </main>
      ) : (
        <main className="staff-card">
          <div className="staff-hello">
            <small>{who.business_name}</small>
            <h1>Redeem a coupon</h1>
            <p>Type the 4-character code from the visitor’s phone.</p>
          </div>
          <form onSubmit={lookup} className="staff-form">
            <input className="code-input" value={code} maxLength={4} autoCapitalize="characters" autoComplete="off" autoFocus aria-label="Coupon code"
              onChange={(e) => { setDone(null); setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')); }} placeholder="7K2Q" />
            <button className="btn btn-green" disabled={busy || code.length < 4}>{busy && !found ? 'Checking…' : 'Check code'}</button>
          </form>
          {err ? <div className="staff-err" role="alert">{err}</div> : null}

          {done ? (
            <div className="staff-done" role="status">
              <span className="staff-done-i"><Icon name="check" size={30} color="#fff" width={3} /></span>
              <b>Redeemed {done.code}</b>
              <span>{done.price !== null && done.price !== undefined ? `Charge the visitor ${money(done.price)}.` : 'Give the visitor their deal.'}</span>
            </div>
          ) : null}

          {found ? (
            <div className={`staff-result ${found.is_valid ? 'ok' : 'bad'}`}>
              <div className="sr-head">
                <Icon name={found.is_valid ? 'check' : 'shield'} width={2.6} />
                {found.is_valid ? 'Valid coupon' : found.redeemed_at ? `Already used ${formatTime(found.redeemed_at)}` : 'This coupon has expired'}
              </div>
              <div className="sr-body">
                <div className="sr-title">{found.title}</div>
                {found.deal_price_cents !== null ? <div className="row"><span>Charge the visitor</span><b>{money(found.deal_price_cents)}</b></div> : null}
                <div className="row"><span>Claimed</span><b>{formatTime(found.claimed_at)}</b></div>
                {found.is_valid ? <button className="btn btn-green" onClick={redeem} disabled={busy}>{busy ? 'Saving…' : 'Mark as redeemed'}</button> : null}
              </div>
            </div>
          ) : null}
        </main>
      )}
      <p className="staff-foot">Staff can only redeem coupons here. Questions? Ask your manager.</p>
    </div>
  );
}

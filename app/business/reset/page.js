'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { LogoMark } from '@/components/ui';

// Two steps on one page: ask for a reset link, then (arriving from the email link) choose a new password.
export default function Reset() {
  const router = useRouter();
  const [mode, setMode] = useState('request');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => { if (event === 'PASSWORD_RECOVERY') setMode('set'); });
    if (typeof window !== 'undefined' && window.location.hash.includes('type=recovery')) setMode('set');
    return () => data.subscription.unsubscribe();
  }, []);

  async function request(e) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/business/reset` });
    setBusy(false);
    setMsg(error ? { type: 'error', text: error.message } : { type: 'success', text: `If ${email.trim()} has a Holler account, a reset link is on its way. Check your inbox.` });
  }
  async function save(e) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { setMsg({ type: 'error', text: error.message }); return; }
    const { data: admin } = await supabase.rpc('is_admin');
    router.replace(admin ? '/admin' : '/business');
  }

  return (
    <div className="auth-wrap">
      <div className="auth">
        <div className="logo"><LogoMark size={36} />Holler <small style={{ color: 'var(--green)', opacity: 1 }}>for Business</small></div>
        {mode === 'request' ? (
          <>
            <div><h1 style={{ fontSize: 30 }}>Reset your password</h1><p className="sub">We’ll email you a link to choose a new one.</p></div>
            <form className="form" onSubmit={request}>
              <label className="field">Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              {msg ? <div className={msg.type}>{msg.text}</div> : null}
              <button className="btn btn-orange" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
            </form>
          </>
        ) : (
          <>
            <div><h1 style={{ fontSize: 30 }}>Choose a new password</h1><p className="sub">At least 8 characters.</p></div>
            <form className="form" onSubmit={save}>
              <label className="field">New password<input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
              {msg ? <div className={msg.type}>{msg.text}</div> : null}
              <button className="btn btn-orange" disabled={busy}>{busy ? 'Saving…' : 'Save and sign in'}</button>
            </form>
          </>
        )}
        <p style={{ fontSize: 14, margin: 0 }}><Link href="/business/login">← Back to sign in</Link></p>
      </div>
    </div>
  );
}

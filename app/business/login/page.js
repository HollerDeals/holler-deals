'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { LogoMark } from '@/components/ui';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setError(error.message.includes('confirm') ? 'Please confirm your email first, using the link we sent you.' : 'That email and password didn’t match.');
      return;
    }
    const { data: admin } = await supabase.rpc('is_admin');
    router.replace(admin ? '/admin' : '/business');
  }

  return (
    <div className="auth-wrap">
    <div className="auth">
      <div className="logo"><LogoMark size={36} />Holler <small style={{ color: 'var(--green)', opacity: 1 }}>for Business</small></div>
      <div>
        <h1 style={{ fontSize: 30 }}>Sign in</h1>
        <p className="sub">Post deals, redeem coupons and see your results.</p>
      </div>
      <form className="form" onSubmit={submit}>
        <label className="field">Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field"><span className="field-row">Password<Link href="/business/reset" className="link-sm">Forgot password?</Link></span><input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error ? <div className="error">{error}</div> : null}
        <button className="btn btn-orange" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p style={{ fontSize: 14, color: 'var(--muted)', margin: 0 }}>New to Holler? <Link href="/business/signup" style={{ fontWeight: 600 }}>Create a business account</Link></p>
      <p style={{ fontSize: 14, margin: 0 }}><Link href="/">← Back to deals</Link></p>
    </div>
    </div>
  );
}

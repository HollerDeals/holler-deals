'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { LogoMark } from '@/components/ui';

// Where to go once fully signed in.
async function home() {
  const { data: admin } = await supabase.rpc('is_admin');
  return admin ? '/admin' : '/business';
}

// True when this account has an authenticator app and still needs to enter a code.
async function needsCode() {
  try {
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    return data?.nextLevel === 'aal2' && data?.currentLevel !== 'aal2';
  } catch {
    return false;
  }
}

export default function Login() {
  const router = useRouter();
  const [step, setStep] = useState('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Sent here mid-sign-in (signed in, code still needed): go straight to the code step.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('step') !== 'code') return;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session && (await needsCode())) setStep('code');
      else if (session) router.replace(await home());
    })();
  }, [router]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setBusy(false);
      setError(error.message.includes('confirm') ? 'Please confirm your email first, using the link we sent you.' : 'That email and password didn’t match.');
      return;
    }
    if (await needsCode()) {
      setBusy(false);
      setStep('code');
      return;
    }
    router.replace(await home());
  }

  async function verify(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const factor = factors?.totp?.[0];
    if (!factor) {
      setBusy(false);
      setError('We couldn’t find your authenticator app. Sign out and try again.');
      return;
    }
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.replace(/\s/g, '') });
    if (error) {
      setBusy(false);
      setError('That code didn’t work. Codes change every 30 seconds, so try the newest one.');
      return;
    }
    router.replace(await home());
  }

  async function startOver() {
    await supabase.auth.signOut();
    setStep('password');
    setCode('');
    setError('');
  }

  return (
    <div className="auth-wrap">
    <div className="auth">
      <div className="logo"><LogoMark size={36} />Holler <small style={{ color: 'var(--green)', opacity: 1 }}>for Business</small></div>
      {step === 'code' ? (
        <>
          <div>
            <h1 style={{ fontSize: 30 }}>Enter your code</h1>
            <p className="sub">Open your authenticator app and type the 6-digit code for Holler.</p>
          </div>
          <form className="form" onSubmit={verify}>
            <label className="field">6-digit code
              <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus
                value={code} onChange={(e) => setCode(e.target.value)} className="code-input" />
            </label>
            {error ? <div className="error">{error}</div> : null}
            <button className="btn btn-orange" disabled={busy}>{busy ? 'Checking…' : 'Sign in'}</button>
          </form>
          <p style={{ fontSize: 14, color: 'var(--muted)', margin: 0 }}>Lost your phone? Email <a href="mailto:support@hollerdeals.com" style={{ fontWeight: 600 }}>support@hollerdeals.com</a> and we’ll help you get back in.</p>
          <p style={{ fontSize: 14, margin: 0 }}><button type="button" className="link-sm" onClick={startOver} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>← Use a different account</button></p>
        </>
      ) : (
        <>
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
        </>
      )}
    </div>
    </div>
  );
}

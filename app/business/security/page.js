'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { BizShell, Loading, useAccount } from '@/components/biz';
import { Icon } from '@/components/ui';

// Turn two-step sign-in (an authenticator app code) on or off.
export default function Security() {
  const router = useRouter();
  const acct = useAccount({ requireBusiness: false });
  const [factor, setFactor] = useState(undefined); // the verified app, null if none
  const [setup, setSetup] = useState(null); // { id, qr, secret } while linking an app
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [required, setRequired] = useState(false);

  const isAdmin = acct.profile?.role === 'admin';

  useEffect(() => {
    setRequired(new URLSearchParams(window.location.search).get('required') === '1');
  }, []);

  useEffect(() => {
    if (acct.loading) return;
    supabase.auth.mfa.listFactors().then(({ data }) => setFactor(data?.totp?.[0] || null));
  }, [acct.loading]);

  async function start() {
    setBusy(true);
    setError('');
    // Clear any half-finished setup from an earlier try.
    const { data: list } = await supabase.auth.mfa.listFactors();
    for (const f of list?.all || []) {
      if (f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Holler ${new Date().toISOString().slice(0, 10)}` });
    setBusy(false);
    if (error) {
      setError('Two-step sign-in couldn’t be set up just now. Please try again in a few minutes.');
      return;
    }
    setSetup({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function confirm(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: setup.id, code: code.replace(/\s/g, '') });
    setBusy(false);
    if (error) {
      setError('That code didn’t work. Codes change every 30 seconds, so try the newest one.');
      return;
    }
    const { data } = await supabase.auth.mfa.listFactors();
    setFactor(data?.totp?.[0] || null);
    setSetup(null);
    setCode('');
    setDone(true);
  }

  async function turnOff() {
    if (!window.confirm('Turn off two-step sign-in? Anyone with your password could then sign in.')) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
    setBusy(false);
    if (error) { setError('Couldn’t turn it off. Sign out, sign back in with your code, and try again.'); return; }
    setFactor(null);
    setDone(false);
  }

  if (acct.loading || factor === undefined) return <BizShell admin={isAdmin}><Loading /></BizShell>;

  return (
    <BizShell admin={isAdmin} business={acct.business}>
      <div className="page-head">
        <div>
          <div className="eyebrow">Account</div>
          <h1>Sign-in security</h1>
        </div>
      </div>

      <div className="sec-card">
        <div className={`sec-status ${factor ? 'on' : 'off'}`}>
          <Icon name="shield" size={22} />
          <div>
            <b>Two-step sign-in is {factor ? 'on' : 'off'}</b>
            <span>{factor
              ? 'Each time you sign in, you’ll enter a 6-digit code from your authenticator app after your password.'
              : 'Add a second step to signing in: a 6-digit code from an app on your phone. Even someone with your password can’t get in without it.'}</span>
          </div>
        </div>

        {required && !factor && !setup ? (
          <div className="sec-note">Admin accounts need two-step sign-in to use the console. It takes about a minute.</div>
        ) : null}

        {done ? (
          <div className="sec-done">
            <b>You’re protected.</b> Next time you sign in, have your phone handy for the code.
            {isAdmin ? <div style={{ marginTop: 12 }}><Link href="/admin" className="btn btn-orange">Go to the admin console</Link></div> : null}
          </div>
        ) : null}

        {!factor && !setup ? (
          <div className="sec-actions">
            <button className="btn btn-orange" onClick={start} disabled={busy}>{busy ? 'Getting ready…' : 'Turn on two-step sign-in'}</button>
            {required && error ? <button className="btn btn-ghost" onClick={() => router.replace('/admin')}>Skip for now</button> : null}
          </div>
        ) : null}

        {setup ? (
          <form className="sec-setup" onSubmit={confirm}>
            <ol>
              <li>Open an authenticator app on your phone, such as Google Authenticator, Microsoft Authenticator or 1Password.</li>
              <li>Tap <b>add</b> (often a + button) and scan this code.</li>
              <li>Type the 6-digit code the app shows for Holler.</li>
            </ol>
            <div className="sec-qr">
              <img src={setup.qr} alt="Code to scan with your authenticator app" width={180} height={180} />
              <div>
                <div className="sec-secret-label">Can’t scan? Enter this key in the app instead:</div>
                <code className="sec-secret">{setup.secret.replace(/(.{4})/g, '$1 ').trim()}</code>
              </div>
            </div>
            <label className="field">6-digit code
              <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required value={code} onChange={(e) => setCode(e.target.value)} className="code-input" />
            </label>
            <div className="sec-actions">
              <button className="btn btn-orange" disabled={busy}>{busy ? 'Checking…' : 'Confirm and turn on'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => { setSetup(null); setCode(''); setError(''); }}>Cancel</button>
            </div>
          </form>
        ) : null}

        {factor && !isAdmin ? (
          <div className="sec-actions"><button className="btn btn-ghost" onClick={turnOff} disabled={busy}>Turn off two-step sign-in</button></div>
        ) : null}

        {error ? <div className="error" style={{ marginTop: 12 }}>{error}</div> : null}

        <p className="sec-help">Lost your phone? Email <a href="mailto:support@hollerdeals.com">support@hollerdeals.com</a> and we’ll help you get back in.</p>
      </div>
    </BizShell>
  );
}

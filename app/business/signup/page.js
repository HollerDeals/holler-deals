'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Icon, LogoMark } from '@/components/ui';

const CATEGORIES = ['Attraction', 'Restaurant', 'Show', 'Outdoors', 'Shop'];

function Signup() {
  const router = useRouter();
  const businessOnly = useSearchParams().get('step') === 'business';
  const [f, setF] = useState({ fullName: '', email: '', password: '', name: '', category: 'Attraction', address: '', phone: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const placeSlug = useSearchParams().get('place');
  const [claiming, setClaiming] = useState('');

  // Coming from a place page's "Is this your business?" link: fill in what Holler already knows.
  useEffect(() => {
    if (!placeSlug) return;
    supabase.from('directory').select('name,category,address').eq('slug', placeSlug).maybeSingle().then(({ data }) => {
      if (!data) return;
      setClaiming(data.name);
      try { localStorage.setItem('holler_claim_place', placeSlug); } catch { /* storage off */ }
      setF((cur) => ({ ...cur, name: cur.name || data.name, category: CATEGORIES.includes(data.category) ? data.category : cur.category, address: cur.address || data.address || '' }));
    });
  }, [placeSlug]);

  useEffect(() => {
    if (!businessOnly) return;
    supabase.auth.getSession().then(({ data }) => { if (!data.session) router.replace('/business/login'); });
  }, [businessOnly, router]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const business = { p_name: f.name.trim(), p_category: f.category, p_address: f.address.trim(), p_phone: f.phone.trim() };

    if (!businessOnly) {
      const { data, error } = await supabase.auth.signUp({
        email: f.email,
        password: f.password,
        options: { data: { full_name: f.fullName, business }, emailRedirectTo: `${window.location.origin}/business/login` },
      });
      if (error) { setBusy(false); setError(error.message); return; }
      if (!data.session) {
        // Email confirmation is on: finish creating the business after they confirm and sign in.
        localStorage.setItem('holler_pending_business', JSON.stringify(business));
        setBusy(false);
        setCheckEmail(true);
        return;
      }
    }
    const { error: bizError } = await supabase.rpc('create_my_business', business);
    setBusy(false);
    if (bizError) { setError(bizError.message); return; }
    router.replace('/business/deals/new?first=1');
  }

  if (checkEmail) {
    return (
      <div className="auth-wrap"><div className="auth">
        <div className="logo"><LogoMark size={36} />Holler</div>
        <h1 style={{ fontSize: 30 }}>Check your email</h1>
        <p className="sub">We sent a confirmation link to <b>{f.email}</b>. Tap it, then sign in to finish setting up {f.name}.</p>
        <Link href="/business/login" className="btn btn-orange">Go to sign in</Link>
      </div></div>
    );
  }

  return (
    <div className="shell">
      <section className="signup-side" style={{ flex: '1 1 380px', color: '#fff', padding: '48px clamp(24px,4vw,64px)', display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div className="logo"><LogoMark size={36} />Holler <small>for Business</small></div>
        <div>
          <h1 style={{ fontSize: 'clamp(32px,4vw,46px)', lineHeight: 1.05, maxWidth: 520 }}>Fill your slow hours with visitors already in town.</h1>
          <p style={{ margin: '16px 0 0', fontSize: 17, lineHeight: 1.5, color: '#E6EFE9', maxWidth: 480 }}>
            Post a flash deal in 30 seconds. Visitors in Pigeon Forge, Gatlinburg and Sevierville see it right away.
          </p>
        </div>
        <div style={{ background: 'rgba(255,255,255,.1)', borderRadius: 18, padding: 20, maxWidth: 480, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.6px', color: '#F5C9AE' }}>FOUNDING MEMBER OFFER</div>
          {['No Holler fees during the founding period', 'Then a simple monthly plan, with a founding discount on your first year', 'No contract. Cancel any time.'].map((t) => (
            <div key={t} style={{ display: 'flex', gap: 10, fontSize: 15 }}><Icon name="check" color="#F59E6B" width={2.6} />{t}</div>
          ))}
        </div>
      </section>
      <section style={{ flex: '1 1 420px', padding: '48px clamp(24px,4vw,64px)', display: 'flex', flexDirection: 'column', gap: 20, justifyContent: 'center' }}>
        <h2 style={{ fontSize: 28 }}>{businessOnly ? 'Tell us about your business' : 'Create your account'}</h2>
        {claiming ? <div className="claim-note"><Icon name="check" size={16} width={2.6} />Claiming <b>{claiming}</b>. We filled in what we know, so just check it.</div> : null}
        <form className="form" onSubmit={submit} style={{ maxWidth: 520 }}>
          {!businessOnly && (
            <>
              <label className="field">Your name<input required value={f.fullName} onChange={set('fullName')} autoComplete="name" /></label>
              <div className="fields">
                <label className="field">Email<input type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></label>
                <label className="field">Password<input type="password" required minLength={8} value={f.password} onChange={set('password')} autoComplete="new-password" /><small>At least 8 characters</small></label>
              </div>
            </>
          )}
          <label className="field">Business name<input required value={f.name} onChange={set('name')} /></label>
          <div className="field">Category
            <div className="seg">
              {CATEGORIES.map((c) => (
                <button type="button" key={c} className={f.category === c ? 'on' : ''} onClick={() => setF({ ...f, category: c })}>{c}</button>
              ))}
            </div>
          </div>
          <label className="field">Address<input required value={f.address} onChange={set('address')} placeholder="Street, city" /></label>
          <label className="field">Business phone<input type="tel" value={f.phone} onChange={set('phone')} /></label>
          {error ? <div className="error">{error}</div> : null}
          <button className="btn btn-orange" disabled={busy}>{busy ? 'Setting up…' : 'Continue to your first deal'}</button>
          {!businessOnly && <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>Already on Holler? <Link href="/business/login" style={{ fontWeight: 600 }}>Sign in</Link></p>}
        </form>
      </section>
    </div>
  );
}

export default function SignupPage() {
  return <Suspense><Signup /></Suspense>;
}

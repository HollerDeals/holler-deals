'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { supabase } from '@/lib/supabase';
import { Icon, LogoMark } from '@/components/ui';
import { SkyScene } from '@/components/scene';
import { SiteFooter, TopNav } from '@/components/site';
import { Mascot } from '@/components/mascot';

const BENEFITS = [
  ['check', 'Free for you, always', 'We print and ship the signs. There’s nothing to buy and nothing to manage.'],
  ['bolt', 'Happier guests', 'Guests save money on the things they were going to do anyway. Happy guests leave better reviews.'],
  ['users', 'Fewer “what should we do?” texts', 'One scan answers it, with live deals sorted by what’s happening right now.'],
  ['dollar', 'A thank-you for your guests’ business', 'Ask us about sharing in the revenue when your guests redeem Holler deals.'],
];

export default function Partners() {
  const [qr, setQr] = useState('');
  const [f, setF] = useState({ name: '', company: '', email: '', phone: '', properties_count: '', message: '' });
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  useEffect(() => { QRCode.toDataURL('https://hollerdeals.com/welcome', { margin: 0, width: 300, color: { dark: '#15231B', light: '#ffffff' } }).then(setQr); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setState('sending'); setError('');
    const { error } = await supabase.from('partner_leads').insert({
      name: f.name.trim(), company: f.company.trim() || null, email: f.email.trim(), phone: f.phone.trim() || null,
      properties_count: f.properties_count ? parseInt(f.properties_count, 10) : null, message: f.message.trim() || null,
    });
    if (error) { setState('idle'); setError('That didn’t go through. Please check your email address and try again.'); return; }
    setState('sent');
  }

  return (
    <div className="site">
      <header className="page-hero biz-hero">
        <SkyScene height={200} />
        <TopNav />
        <div className="wrap biz-hero-inner">
          <div className="biz-hero-copy">
            <div className="eyebrow light">For cabins, condos and vacation rentals</div>
            <h1>Give your guests the best of the Smokies the moment they walk in.</h1>
            <p>A Holler sign in each rental puts today’s best local deals one scan away. Your guests save on attractions, restaurants and shows. You get happier guests and better reviews, at no cost.</p>
            <div className="cta-row">
              <a href="#join" className="btn btn-orange">Become a partner <Icon name="arrow" color="#fff" size={18} /></a>
              <a href="/welcome" className="btn btn-glass">See what guests see</a>
            </div>
          </div>
          <div className="tent-wrap" aria-hidden="true">
            <div className="tent">
              <div className="tent-top"><LogoMark size={30} /><b>Holler</b></div>
              <div className="tent-title">Welcome to the Smokies!</div>
              <div className="tent-sub">Scan for today’s best local deals</div>
              <div className="tent-qr">{qr ? <img src={qr} alt="" width={150} height={150} /> : null}</div>
              <div className="tent-foot">Attractions · Food · Shows · Outdoors</div>
              <div className="tent-bear"><Mascot pose="wave" size={80} /></div>
            </div>
            <div className="tent-shadow" />
          </div>
        </div>
      </header>

      <main className="biz-main">
        <section className="wrap section">
          <div className="section-head">
            <div className="eyebrow">Why partner with Holler</div>
            <h2>A better welcome, with zero extra work</h2>
          </div>
          <div className="features four">
            {BENEFITS.map(([icon, t, d]) => (
              <div key={t} className="feature"><span className="feature-icon"><Icon name={icon} size={22} color="#6D28D9" width={2.1} /></span><b>{t}</b><p>{d}</p></div>
            ))}
          </div>
        </section>

        <section className="band-light">
          <div className="wrap section">
            <div className="section-head"><div className="eyebrow">How it works</div><h2>Up and running in a week</h2></div>
            <div className="steps3">
              {[
                ['We send your signs', 'Tabletop signs and fridge magnets, each with a QR code made for your properties.', '1'],
                ['Place one in each rental', 'Kitchen counter, entry table or fridge: anywhere guests look when they arrive.', '2'],
                ['Guests scan and save', 'They see live deals, claim them on their phone and show them at the counter.', '3'],
              ].map(([t, d, n]) => <div key={n} className="step3"><span className="step3-n">{n}</span><b>{t}</b><p>{d}</p></div>)}
            </div>
          </div>
        </section>

        <section className="wrap section" id="join">
          <div className="join">
            <div className="join-copy">
              <div className="eyebrow">Become a partner</div>
              <h2>Let’s get Holler into your rentals</h2>
              <p>Tell us a little about your properties and we’ll be in touch within one business day.</p>
              <ul>
                <li><Icon name="check" size={16} width={2.6} color="#6D28D9" />Free signs and magnets, shipped to you</li>
                <li><Icon name="check" size={16} width={2.6} color="#6D28D9" />A QR code unique to your company</li>
                <li><Icon name="check" size={16} width={2.6} color="#6D28D9" />Monthly report of guest scans and savings</li>
              </ul>
            </div>
            {state === 'sent' ? (
              <div className="join-form sent">
                <Mascot pose="wave" size={120} />
                <h3>Thanks, {f.name.split(' ')[0] || 'friend'}!</h3>
                <p>We got your details and will reach out to {f.email} within one business day.</p>
              </div>
            ) : (
              <form className="join-form form" onSubmit={submit}>
                <div className="fields">
                  <label className="field">Your name<input required value={f.name} onChange={set('name')} autoComplete="name" /></label>
                  <label className="field">Company<input value={f.company} onChange={set('company')} autoComplete="organization" /></label>
                </div>
                <div className="fields">
                  <label className="field">Email<input type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></label>
                  <label className="field">Phone<input type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" /></label>
                </div>
                <label className="field">How many rentals do you manage?<input inputMode="numeric" value={f.properties_count} onChange={(e) => setF({ ...f, properties_count: e.target.value.replace(/[^0-9]/g, '') })} placeholder="e.g. 12" /></label>
                <label className="field">Anything else?<textarea value={f.message} onChange={set('message')} placeholder="Areas you cover, questions, best time to call…" /></label>
                {error ? <div className="error">{error}</div> : null}
                <button className="btn btn-orange" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send'}</button>
              </form>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/ui';
import { SkyScene } from '@/components/scene';
import { SiteFooter, TopNav } from '@/components/site';
import { Mascot } from '@/components/mascot';

const COMPARE = [
  ['What it costs', 'Pay up front for an ad, whether it brings anyone in or not', 'Simple monthly plans for any size business, no per-coupon fees, cancel any time. Founding members pay nothing to start.'],
  ['Changing your offer', 'Printed months ahead. Stuck with it all season.', 'Post, change or end a deal in 30 seconds, any time of day'],
  ['Who sees it', 'Whoever happens to grab a booklet', 'Visitors searching on their phones for something to do right now'],
  ['Filling a slow hour', 'Not possible', 'Flash deals go live in minutes, then end when you’re full'],
  ['For your visitors', 'Drive around collecting books, then lose them in the car', 'Always on the phone already in their pocket'],
  ['Knowing what worked', 'Hard to track, mostly guesswork', 'Every claim and redemption, counted on your dashboard'],
  ['Copied coupons', 'Photocopies and screenshots work fine', 'Single-use codes and a live coupon screen that can’t be faked'],
];

const FEATURES = [
  ['bolt', 'Flash deals', 'Rain rolled in? Afternoon dead? Post a 2-hour deal and fill the gap.'],
  ['tag', 'You set the limit', 'Choose exactly how many coupons. When they’re gone, the deal closes itself.'],
  ['shield', 'Fraud-proof codes', 'Every code works once. A live, ticking coupon screen beats screenshots.'],
  ['scan', 'Redeem in seconds', 'Staff type the 4-character code on any phone or tablet. No new hardware.'],
  ['grid', 'Live dashboard', 'See claims, redemptions and sales from Holler as they happen.'],
  ['pin', 'Visitors already in town', 'Holler reaches travelers the moment they arrive in the Smokies, while they’re deciding what to do today.'],
];

const PLANS = [
  {
    name: 'Trailhead', price: 99, for: 'Restaurants, shops and smaller attractions',
    features: ['1 live deal at a time, as many as you like each month', 'Your photo on every deal', 'Dashboard and redeem screen', 'Monthly results report'],
  },
  {
    name: 'Ridge', price: 139, popular: true, for: 'Most attractions, shows and busy restaurants',
    features: ['Up to 3 live deals at once', 'Photo gallery and description', 'Scheduled and repeating deals', 'Listed ahead of businesses not on Holler', 'Results by hour and day'],
  },
  {
    name: 'Summit', price: 249, for: 'Big attractions and businesses with more than one location',
    features: ['Everything in Ridge', 'Unlimited live deals', 'Multiple locations and staff logins', 'Results by visitor type and where they found you', 'A monthly check-in call'],
  },
];

const FAQ = [
  ['What does it cost?', 'Plans are $99, $139 or $249 a month, or two months free when you pay yearly. Founding members pay nothing through April 30, 2027, then 40% off for their first year. No per-coupon fees, no contract, cancel any time.'],
  ['Do I need special equipment?', 'No. Your staff redeem coupons from any phone, tablet or computer with a web browser. There’s nothing to install.'],
  ['How do visitors find my deals?', 'We’ve built a growing network of travelers who are in Pigeon Forge, Gatlinburg and Sevierville right now and looking for something to do. They browse Holler on their phones, and your live deals show up the moment you post them, with deals that end soon shown first.'],
  ['What stops people from sharing a code?', 'Each code can only be redeemed once, and it only works at your business. The coupon screen shows a moving color band and a ticking clock, so staff can tell a live phone from a screenshot.'],
  ['How quickly do deals go live?', 'Holler reviews every new deal to keep quality high, usually within minutes during the day. Once approved, it’s live instantly.'],
  ['Can I stop a deal early?', 'Any time, with one tap from your dashboard.'],
];

export default function ForBusiness() {
  const [open, setOpen] = useState(0);
  const [yearly, setYearly] = useState(false);
  return (
    <div className="site">
      <header className="page-hero biz-hero">
        <SkyScene height={200} />
        <TopNav />
        <div className="wrap biz-hero-inner">
          <div className="biz-hero-copy">
            <div className="eyebrow light">For Smoky Mountain businesses</div>
            <h1>Fill your slow hours with visitors already in town.</h1>
            <p>Holler puts your best offers in front of tourists the moment they’re deciding what to do. Post a flash deal in 30 seconds, and see exactly how many visitors it brings in.</p>
            <div className="cta-row">
              <Link href="/business/signup" className="btn btn-orange">Become a founding member <Icon name="arrow" color="#fff" size={18} /></Link>
              <Link href="/business/login" className="btn btn-glass">Business sign in</Link>
            </div>
            <div className="hero-points">
              <span><Icon name="check" size={16} width={2.6} color="#F59E6B" />No Holler fees for founding members</span>
              <span><Icon name="check" size={16} width={2.6} color="#F59E6B" />No contract</span>
              <span><Icon name="check" size={16} width={2.6} color="#F59E6B" />Set up in 5 minutes</span>
            </div>
          </div>
          <div className="dash-mock" aria-hidden="true">
            <div className="dm-head"><span className="dm-dot" /><span className="dm-dot" /><span className="dm-dot" /><b>Holler for Business</b></div>
            <div className="dm-body">
              <div className="dm-kpis">
                <div><small>Claimed today</small><b>38</b></div>
                <div><small>Redeemed</small><b>27</b></div>
                <div className="dm-hero"><small>Sales via Holler</small><b>$729</b></div>
              </div>
              <div className="dm-chart">{[22, 35, 28, 46, 40, 62, 78].map((h, i) => <i key={i} style={{ height: `${h}%` }} className={i === 6 ? 'today' : ''} />)}</div>
              <div className="dm-deal"><span className="mini-badge big">40%<small>OFF</small></span><div><b>40% off unlimited laps</b><small>Live · ends in 1h 52m · 18 of 25 claimed</small></div><span className="status s-live">Live</span></div>
            </div>
            <div className="dm-toast"><Icon name="check" size={14} width={2.8} color="#6D28D9" />Coupon 7K2Q redeemed · $27</div>
          </div>
        </div>
      </header>

      <main className="biz-main">
        <section className="wrap section">
          <div className="section-head">
            <div className="eyebrow">Why Holler</div>
            <h2>Coupon books were built for 1995.</h2>
            <p>Visitors don’t plan their day from a booklet anymore. They plan it on their phones, often an hour ahead. Holler meets them there.</p>
          </div>
          <div className="compare">
            <div className="compare-row compare-head"><span /><span>Paper coupon books</span><span><b className="holler-word">Holler</b></span></div>
            {COMPARE.map(([k, old, now]) => (
              <div key={k} className="compare-row">
                <span className="compare-k">{k}</span>
                <span className="compare-old"><i>✕</i>{old}</span>
                <span className="compare-new"><i>✓</i>{now}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="band-light">
          <div className="wrap section">
            <div className="section-head">
              <div className="eyebrow">How it works</div>
              <h2>From slow to busy in three steps</h2>
            </div>
            <div className="steps3">
              {[
                ['Post a deal', 'Pick a discount, a time window and how many coupons. Takes about 30 seconds from your phone.', '1'],
                ['Visitors claim it', 'Tourists nearby see it right away and claim a code on their phone. No app to download.', '2'],
                ['Redeem at the counter', 'Staff type the code to confirm it. You see every redemption on your dashboard.', '3'],
              ].map(([t, d, n]) => (
                <div key={n} className="step3"><span className="step3-n">{n}</span><b>{t}</b><p>{d}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section className="wrap section">
          <div className="section-head">
            <div className="eyebrow">Everything you need</div>
            <h2>Built for the way the Smokies work</h2>
          </div>
          <div className="features">
            {FEATURES.map(([icon, t, d]) => (
              <div key={t} className="feature"><span className="feature-icon"><Icon name={icon} size={22} color="#6D28D9" width={2.1} /></span><b>{t}</b><p>{d}</p></div>
            ))}
          </div>
        </section>

        <section className="band-dark" id="pricing">
          <SkyScene height={140} />
          <div className="wrap section plans-wrap">
            <div className="plans-head">
              <div className="eyebrow light">Simple monthly plans</div>
              <h2>Pick the plan that fits your business.</h2>
              <p>No per-coupon fees, no contract, cancel any time. Every plan includes your dashboard, the redeem screen and a spot in front of Holler’s network of visitors in town.</p>
            </div>

            <div className="founding-banner">
              <span className="fb-badge">Founding offer</span>
              <span><b>Free through April 30, 2027, then 40% off your first year.</b> Only 15 founding spots.</span>
              <Link href="/business/signup" className="fb-link">Claim a spot →</Link>
            </div>

            <div className="billing-toggle" role="group" aria-label="Billing">
              <button type="button" className={!yearly ? 'on' : ''} onClick={() => setYearly(false)}>Monthly</button>
              <button type="button" className={yearly ? 'on' : ''} onClick={() => setYearly(true)}>Yearly <span>2 months free</span></button>
            </div>

            <div className="plans">
              {PLANS.map((p) => (
                <div key={p.name} className={`plan ${p.popular ? 'popular' : ''}`}>
                  {p.popular ? <div className="plan-flag">Most popular</div> : null}
                  <div className="plan-name">{p.name}</div>
                  <div className="plan-for">{p.for}</div>
                  <div className="plan-price">
                    <b>${yearly ? (p.price * 10).toLocaleString() : p.price}</b>
                    <span>{yearly ? '/year' : '/month'}</span>
                  </div>
                  <div className="plan-founding">Founding members: ${Math.round(p.price * 0.6)}/mo your first year</div>
                  <ul>
                    {p.features.map((t) => (
                      <li key={t}><Icon name="check" size={16} width={2.6} color="#6D28D9" />{t}</li>
                    ))}
                  </ul>
                  <Link href="/business/signup" className={`btn ${p.popular ? 'btn-orange' : 'btn-ghost-dark'}`} style={{ width: '100%' }}>Start free</Link>
                </div>
              ))}
            </div>
            <p className="plans-note">Founding members pay nothing until April 30, 2027. A few Ridge and Summit tools are rolling out during the founding period.</p>
          </div>
        </section>

        <section className="wrap section faq-wrap">
          <div className="section-head faq-side">
            <div className="eyebrow">Questions</div>
            <h2>Good to know</h2>
            <p>Anything else on your mind? Email <a href="mailto:support@hollerdeals.com">support@hollerdeals.com</a> and a real person in the Smokies will write back.</p>
          </div>
          <div className="faq">
            {FAQ.map(([q, a], i) => (
              <div key={q} className={`faq-item ${open === i ? 'open' : ''}`}>
                <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>{q}<span aria-hidden="true">+</span></button>
                <div className="faq-a" hidden={open !== i}><p>{a}</p></div>
              </div>
            ))}
          </div>
        </section>

        <section className="wrap section">
          <div className="final-cta">
            <Mascot pose="phone" size={150} />
            <div>
              <h2>Ready to holler at more customers?</h2>
              <p>Set up your business in about five minutes. Post your first deal today.</p>
            </div>
            <Link href="/business/signup" className="btn btn-orange">Get started free <Icon name="arrow" color="#fff" size={18} /></Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

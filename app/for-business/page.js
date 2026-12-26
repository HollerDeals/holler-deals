'use client';
import { supabase } from '@/lib/supabase';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PLANS } from '@/lib/plans';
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

const TIMELINE = [
  ['2:00 PM', 'It’s dead in here', 'A quiet Tuesday. Rides are running, tables are set, nobody’s coming in.', 'clock'],
  ['2:01 PM', 'Post a deal', '“$10 off for the next 2 hours, 25 coupons.” About 30 seconds from your phone.', 'bolt'],
  ['2:02 PM', 'Visitors see it', 'Travelers already in town, deciding what to do next, find it on Holler.', 'pin'],
  ['2:20 PM', 'They walk in', 'They show the live coupon. Staff type the code and charge the deal price.', 'scan'],
  ['4:00 PM', 'It ends itself', 'The deal closes on time or when coupons run out. You see every visitor it brought.', 'check'],
];

const SLOW_MOMENTS = [
  ['Rain rolls in', 'Outdoor plans are off and visitors are hunting for something indoors. Post a deal and catch them while they’re deciding.', 'Mini golf, arcades, shows, museums'],
  ['The mid-week lull', 'Tuesday to Thursday afternoons are quiet across the Parkway. A 2-hour deal fills the gap.', 'Attractions, go-karts, fudge and gift shops'],
  ['Between the rushes', 'Lunch is over, dinner hasn’t started. Fill the 2 to 5 PM dip without changing your menu.', 'Restaurants, pancake houses, cafés'],
  ['Empty seats tonight', 'Unsold seats for the 7 PM show? Post a deal at 4 and fill them before curtain.', 'Dinner shows, theaters, tours'],
];

const PROOF = [
  ['85%', 'of leisure travelers choose activities after they arrive', 'Think with Google'],
  ['11.5M', 'visits to Great Smoky Mountains National Park in 2025', 'National Park Service'],
  ['Up to 10×', 'higher redemption for phone coupons than printed inserts', 'Industry coupon data'],
  ['30 sec', 'to post a deal from your phone, any time of day', 'Holler'],
];

const FEATURES = [
  ['bolt', 'One-tap “We’re slow”', 'Afternoon dead? Tap once and your best deal runs again for the next hour or two.'],
  ['clock', 'Flash deals on your schedule', 'Rain rolled in? Post a 2-hour deal from your phone and fill the gap.'],
  ['tag', 'You set the limit', 'Choose exactly how many coupons. When they’re gone, the deal closes itself.'],
  ['shield', 'Fraud-proof codes', 'Every code works once. A live, ticking coupon screen beats screenshots.'],
  ['scan', 'Redeem in seconds', 'Staff type the 4-character code on any phone or tablet. No new hardware.'],
  ['grid', 'Live dashboard', 'See claims, redemptions and sales from Holler as they happen.'],
  ['users', 'Staff PINs and a redemption log', 'Each employee redeems with their own PIN, and you see who redeemed every coupon.'],
  ['check', 'Nothing for visitors to download', 'Visitors claim in their phone’s browser. No app, no account, so fewer people give up before they reach you.'],
  ['pin', 'Visitors already in town', 'Holler reaches travelers the moment they arrive in the Smokies, while they’re deciding what to do today.'],
];


const FAQ = [
  ['What does it cost?', 'Plans are $99, $139 or $249 a month, or two months free when you pay yearly. Founding members pay nothing through April 30, 2027, then 40% off for their first year. No per-coupon fees, no contract, cancel any time.'],
  ['What if I’m slow right now?', 'Post a deal from your phone and set it to run for the next hour or two. Visitors browsing Holler see it as soon as it’s live, with deals ending soon shown first. When the coupons run out or the time is up, it closes on its own.'],
  ['Do I need special equipment?', 'No. Your staff redeem coupons from any phone, tablet or computer with a web browser. There’s nothing to install.'],
  ['How do visitors find my deals?', 'We’ve built a growing network of travelers who are in Pigeon Forge, Gatlinburg and Sevierville right now and looking for something to do. They browse Holler on their phones, and your live deals show up the moment you post them, with deals that end soon shown first.'],
  ['What stops people from sharing a code?', 'Each code can only be redeemed once, and it only works at your business. The coupon screen shows a moving color band and a ticking clock, so staff can tell a live phone from a screenshot.'],
  ['How quickly do deals go live?', 'Holler reviews every new deal to keep quality high, usually within minutes during the day. Once approved, it’s live instantly.'],
  ['Can I stop a deal early?', 'Any time, with one tap from your dashboard.'],
];

const TRUST = [
  ['One-time codes', 'Every coupon works once, only at your business, and stops shortly after the deal ends. Screenshots can’t be reused.'],
  ['Staff PINs and a full log', 'Each staff member redeems with their own PIN, and you see who redeemed every coupon, and when.'],
  ['Two-step sign-in', 'Protect your account with an authenticator app, the same way your bank does.'],
  ['You stay in control', 'Pause or end any deal in one tap, set coupon limits, and decide which hours to fill.'],
  ['No commission, no contract', 'A flat monthly plan. Holler never takes a cut of your sales, and you can leave any time.'],
  ['Visitor privacy', 'Visitors don’t need an account and we never sell personal information.'],
];

export default function ForBusiness() {
  const [open, setOpen] = useState(0);
  const [yearly, setYearly] = useState(false);
  const [invited, setInvited] = useState(false);
  const [net, setNet] = useState(null);
  useEffect(() => {
    // An owner's invite link: remember who sent it, so it's credited when this business signs up.
    const inv = new URLSearchParams(window.location.search).get('invite');
    if (inv && /^[0-9a-f-]{36}$/i.test(inv)) { try { localStorage.setItem('holler_invite', inv); } catch { /* storage off */ } setInvited(true); }
    supabase.rpc('network_stats').then(({ data }) => setNet(data?.[0] || null));
  }, []);
  return (
    <div className="site">
      <header className="page-hero biz-hero">
        <SkyScene height={200} />
        <TopNav />
        <div className="wrap biz-hero-inner">
          <div className="biz-hero-copy">
            {invited ? <div className="invited-note"><Icon name="users" size={15} />A local business owner sent you this</div> : null}
            <div className="eyebrow light">For Smoky Mountain businesses</div>
            <h1>Fill your slow hours with visitors already in town.</h1>
            <p>When it’s slow, post a deal from your phone and visitors already in town see it in minutes. Every coupon is digital, counted and can’t be copied, so you see exactly who it brought in.</p>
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
        <section className="slow-band">
          <div className="wrap section">
            <div className="section-head light">
              <div className="eyebrow light">Your slowest hour</div>
              <h2>Empty at 2. Busy by 3.</h2>
              <p>Coupon books and billboards can’t react to a slow afternoon. Holler can. Here’s what a quiet Tuesday looks like with a flash deal.</p>
            </div>
            <ol className="slow-timeline">
              {TIMELINE.map(([time, title, text, icon], i) => (
                <li key={time} className={i === 0 ? 'is-slow' : i === TIMELINE.length - 1 ? 'is-done' : ''}>
                  <span className="st-dot"><Icon name={icon} size={18} color="#fff" width={2.3} /></span>
                  <time>{time}</time>
                  <b>{title}</b>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
            <p className="slow-note">An example afternoon. Your results show up live on your dashboard, so you’ll know exactly what each deal brought in.</p>
          </div>
        </section>

        <section className="wrap section">
          <div className="section-head">
            <div className="eyebrow">Made for slow moments</div>
            <h2>Every business has a dead hour. Now you can do something about it.</h2>
          </div>
          <div className="moments">
            {SLOW_MOMENTS.map(([t, d, who], i) => (
              <div key={t} className={`moment m${i}`}>
                <b>{t}</b>
                <p>{d}</p>
                <small>{who}</small>
              </div>
            ))}
          </div>
        </section>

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

        <section className="wrap section proof-wrap">
          <div className="section-head">
            <div className="eyebrow">Why digital wins</div>
            <h2>Visitors decide on their phones, after they arrive.</h2>
            <p>That’s the moment a printed coupon book can’t reach, and exactly when Holler shows up.</p>
          </div>
          <div className="proof-band">
            {PROOF.map(([n, label, src]) => (
              <div key={label}><b>{n}</b><span>{label}</span><small>{src}</small></div>
            ))}
          </div>
        </section>

        <section className="band-light">
          <div className="wrap section">
            <div className="section-head">
              <div className="eyebrow">How it works</div>
              <h2>From slow to busy in three steps</h2>
              <p>No new hardware, no printing, nothing for visitors to download.</p>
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

        <NetworkBand net={net} />
        <EmptyHourCalc />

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
            <p className="plans-note">Founding members pay nothing until April 30, 2027. Every tool listed is ready to use today.</p>
          </div>
        </section>

        <section className="wrap section trust-wrap" aria-label="Security and trust">
          <div className="section-head">
            <div className="eyebrow">Safe and simple</div>
            <h2>Serious protection, without the paperwork.</h2>
          </div>
          <div className="trust-grid">
            {TRUST.map(([t, d]) => <div key={t} className="trust-item"><Icon name="check" size={18} width={2.6} color="#1F9A5B" /><div><b>{t}</b><span>{d}</span></div></div>)}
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

function CalcRow({ label, value, set, min, max, step = 1, show }) {
  return (
    <label className="calc-row">
      <span className="calc-label">{label}<b>{show(value)}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} />
    </label>
  );
}

// "What's a slow hour worth?" A simple estimate with the owner's own numbers, compared with the Ridge plan.
function EmptyHourCalc() {
  const [ticket, setTicket] = useState(35);
  const [extra, setExtra] = useState(6);
  const [days, setDays] = useState(12);
  const [off, setOff] = useState(25);
  const ridge = PLANS.find((p) => p.key === 'ridge');
  const perVisit = ticket * (1 - off / 100);
  const monthly = Math.round(perVisit * extra * days);
  const multiple = monthly / ridge.price;
  const fmt = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
  return (
    <section className="wrap section calc-wrap" id="calculator">
      <div className="calc-copy">
        <div className="eyebrow">Your numbers</div>
        <h2>What’s a slow hour worth to you?</h2>
        <p>Move the sliders to match your business. This is only an estimate from the numbers you pick, not a promise, but it shows how few extra visitors it takes for Holler to pay for itself.</p>
      </div>
      <div className="calc-card">
        <CalcRow label="Average spend per customer" value={ticket} set={setTicket} min={5} max={150} step={5} show={(v) => `$${v}`} />
        <CalcRow label="Discount you’d offer" value={off} set={setOff} min={0} max={60} step={5} show={(v) => `${v}%`} />
        <CalcRow label="Extra customers on a slow day" value={extra} set={setExtra} min={1} max={30} show={(v) => v} />
        <CalcRow label="Slow days a month" value={days} set={setDays} min={1} max={30} show={(v) => v} />
        <div className="calc-out">
          <div><span>Extra sales a month</span><b>{fmt(monthly)}</b></div>
          <div><span>Ridge plan</span><b>{fmt(ridge.price)}<small>/mo</small></b></div>
        </div>
        <p className="calc-verdict">{multiple >= 1 ? <>About <b>{multiple >= 10 ? Math.round(multiple) : multiple.toFixed(1)}×</b> what Ridge costs, and founding members pay nothing until May.</> : <>Below the Ridge price at these numbers. Trailhead at ${PLANS[0].price}/mo may fit better, and founding members pay nothing until May.</>}</p>
      </div>
    </section>
  );
}

// Real network numbers. Small ones are left out until they mean something.
function NetworkBand({ net }) {
  if (!net) return null;
  const items = [
    Number(net.places_listed) >= 50 ? [Number(net.places_listed), 'Smokies places listed on Holler'] : null,
    Number(net.place_views) >= 100 ? [Number(net.place_views), 'place page views in the last 30 days'] : null,
    Number(net.deals_seen) >= 200 ? [Number(net.deals_seen), 'times visitors saw a deal in the last 30 days'] : null,
    Number(net.coupons_claimed) >= 50 ? [Number(net.coupons_claimed), 'coupons claimed in the last 30 days'] : null,
  ].filter(Boolean);
  if (!items.length) return null;
  return (
    <section className="wrap net-band" aria-label="Holler by the numbers">
      {items.map(([n, label]) => <div key={label}><b>{n.toLocaleString('en-US')}</b><span>{label}</span></div>)}
    </section>
  );
}

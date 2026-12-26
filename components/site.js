'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { usePathname } from 'next/navigation';
import { Icon, LogoMark } from '@/components/ui';

// Top navigation used on the public site. Transparent over the mountain hero.
export function TopNav({ light = true }) {
  const path = usePathname();
  const links = [['/', 'Deals'], ['/explore', 'Explore'], ['/saved', 'My coupons'], ['/for-business', 'For businesses'], ['/partners', 'Rental partners']];
  return (
    <nav className={`topnav ${light ? 'on-dark' : 'on-light'}`} aria-label="Main">
      <div className="wrap topnav-inner">
        <Link href="/" className="logo brand" aria-label="Holler home"><LogoMark size={38} /><span className="wordmark">Holler</span></Link>
        <div className="topnav-links">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className={path === href ? 'on' : ''}>{label}</Link>
          ))}
        </div>
        <div className="topnav-right">
          <span className="place"><Icon name="pin" size={14} />Pigeon Forge, TN</span>
          <Link href="/business/login" className="nav-cta">Business sign in<Icon name="arrow" size={15} width={2.4} /></Link>
        </div>
      </div>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-ridge" aria-hidden="true">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path d="M0 70 C120 40 220 58 330 36 S520 18 640 44 S860 10 980 34 S1220 20 1320 40 S1420 30 1440 34 V120 H0Z" fill="#2A2147" opacity=".75" />
          <path d="M0 92 C140 70 260 88 400 72 S640 60 780 80 S1040 64 1180 78 S1380 70 1440 74 V120 H0Z" fill="#1C1633" />
        </svg>
        <img src="/bear/bear-sleep-sm.webp" alt="" width="150" height="90" loading="lazy" className="footer-bear" />
        <span className="footer-zzz"><i>z</i><i>z</i><i>z</i></span>
      </div>
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Link href="/" className="logo brand"><LogoMark size={38} /><span className="wordmark">Holler</span></Link>
          <p>Live deals from the best attractions, restaurants and shows in the Great Smoky Mountains. No coupon books, no printing, nothing to download.</p>
        </div>
        <div>
          <h2>Visitors</h2>
          <Link href="/">Today’s deals</Link>
          <Link href="/saved">My coupons</Link>
          <Link href="/explore">Explore the Smokies</Link>
          <Link href="/welcome">How Holler works</Link>
          <Link href="/help">Help and contact</Link>
          <Link href="/about">About Holler</Link>
        </div>
        <div>
          <h2>Things to do</h2>
          <Link href="/things-to-do/pigeon-forge">Pigeon Forge</Link>
          <Link href="/things-to-do/gatlinburg">Gatlinburg</Link>
          <Link href="/things-to-do/sevierville">Sevierville</Link>
          <Link href="/guides/rainy-day">Rainy day ideas</Link>
          <Link href="/guides/with-kids">With kids</Link>
          <Link href="/guides/date-night">Date night</Link>
        </div>
        <div>
          <h2>Businesses</h2>
          <Link href="/for-business">Why Holler</Link>
          <Link href="/business/signup">Become a founding member</Link>
          <Link href="/business/login">Business sign in</Link>
        </div>
        <div>
          <h2>Rentals</h2>
          <Link href="/partners">Rental partner program</Link>
          <a href="mailto:support@hollerdeals.com">support@hollerdeals.com</a>
        </div>
      </div>
      <div className="wrap footer-base">
        <span>© {new Date().getFullYear()} Holler Deals · Made in the Smokies · See y’all on the trail</span>
        <span><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></span>
      </div>
      <div className="footer-mega" aria-hidden="true">Holler</div>
    </footer>
  );
}

// Decorative product shot for the desktop hero: a phone showing a live coupon, with a deal card floating beside it.
export function HeroPhone() {
  const [qr, setQr] = useState('');
  useEffect(() => { QRCode.toDataURL('https://hollerdeals.com', { margin: 0, width: 220, color: { dark: '#15231B', light: '#ffffff' } }).then(setQr); }, []);
  return (
    <div className="hero-visual" aria-hidden="true">
      <div className="hp-phone">
        <div className="hp-notch" />
        <div className="hp-screen">
          <div className="hp-top"><span className="hp-check">✓</span><b>You’re all set!</b><small>Show this screen at the counter</small></div>
          <div className="hp-ticket">
            <div className="live-strip hp-strip"><span>● LIVE COUPON</span><span className="clock">7:42:36 PM</span></div>
            <div className="hp-body">
              <small>Thunder Hollow Go-Karts</small>
              <b>40% off unlimited laps</b>
              <div className="hp-qr">{qr ? <img src={qr} alt="" width={104} height={104} /> : null}</div>
              <div className="hp-code">7 K 2 Q</div>
            </div>
            <div className="hp-foot"><span>Deal price</span><b>$27 <s>$45</s></b></div>
          </div>
        </div>
      </div>
      <div className="hp-float hp-deal">
        <span className="mini-badge big" style={{ background: '#5B3A8C' }}>$15<small>OFF</small></span>
        <div><small>Starlight Barn Dinner Show</small><b>$15 off the 7 PM show</b><span className="urgent">Ends in 2h 10m</span></div>
      </div>
    </div>
  );
}

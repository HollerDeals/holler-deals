'use client';
import Link from 'next/link';
import { money, timeLeft, endsSoon, CATEGORY_COLORS } from '@/lib/util';

// The Holler mark: a sunset tile, two Smoky peaks, and a call echoing off the summit.
export function LogoMark({ size = 34 }) {
  return (
    <svg className="logomark" width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
      <defs>
        <linearGradient id="hlr-g" x1="0" y1="0" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FF9A3C" />
          <stop offset=".52" stopColor="#F03E5E" />
          <stop offset="1" stopColor="#8B3FE0" />
        </linearGradient>
        <linearGradient id="hlr-s" x1="0" y1="0" x2="0" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity=".32" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="34" height="34" rx="10" fill="url(#hlr-g)" />
      <rect width="34" height="34" rx="10" fill="url(#hlr-s)" />
      <circle cx="26.2" cy="9.4" r="2.6" fill="#FFE6A6" />
      <path d="M15.5 28 L23.2 17.6 L31 28 Z" fill="#fff" opacity=".55" />
      <path d="M3 28 L13 12.6 L23 28 Z" fill="#fff" />
      <path d="M9.6 10.2 A4.2 4.2 0 0 1 16.4 10.2" className="echo e1" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M6.9 8.1 A7.4 7.4 0 0 1 19.1 8.1" className="echo e2" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" opacity=".6" />
      <rect x=".5" y=".5" width="33" height="33" rx="9.5" fill="none" stroke="#fff" strokeOpacity=".22" />
    </svg>
  );
}

export function Icon({ name, size = 20, color = 'currentColor', width = 2 }) {
  const p = {
    back: <path d="M15 6l-6 6 6 6" />,
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
    pin: <><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
    tag: <><path d="M20 12l-8 8-9-9V3h8z" /><circle cx="7.5" cy="7.5" r="1.5" /></>,
    bookmark: <path d="M6 3h12v18l-6-4-6 4z" />,
    bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
    check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    grid: <><rect x="3" y="3" width="7" height="9" rx="2" /><rect x="14" y="3" width="7" height="5" rx="2" /><rect x="14" y="12" width="7" height="9" rx="2" /><rect x="3" y="16" width="7" height="5" rx="2" /></>,
    scan: <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10" />,
    plus: <path d="M12 5v14M5 12h14" />,
    nav: <path d="M3 11l18-8-8 18-2-8z" />,
    out: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
    shield: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.9.7 3.1 2.5 3.5 5.2" /></>,
    dollar: <path d="M12 2v20M17 6.5C16 5 14.3 4.5 12 4.5c-2.8 0-4.5 1.4-4.5 3.4 0 4.8 9.5 2.6 9.5 7.7 0 2.1-1.9 3.6-5 3.6-2.4 0-4.2-.8-5.2-2.4" />,
  }[name];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p}</svg>
  );
}

export function Badge({ deal, size }) {
  const bg = CATEGORY_COLORS[deal.businesses?.category || deal.category] || '#D81F5C';
  const style = size ? { width: size, height: size } : undefined;
  return (
    <div className="badge" style={{ '--c': bg, ...style }}>
      {deal.badge}
      {deal.badge_sub ? <small>{deal.badge_sub}</small> : null}
    </div>
  );
}

export function showWas(deal) {
  return deal.regular_price_cents && deal.regular_price_cents !== deal.deal_price_cents;
}

export function DealCard({ deal, index = 0 }) {
  const soon = endsSoon(deal.ends_at);
  return (
    <Link href={`/deal/${deal.id}`} className="deal" style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
      <Badge deal={deal} />
      <div className="deal-mid">
        <div className="biz">{deal.businesses?.name}</div>
        <div className="deal-title">{deal.title}</div>
        <div className="meta">
          <span className={soon ? 'urgent' : ''}>{soon ? <Icon name="clock" size={12} width={2.4} /> : null}{timeLeft(deal.ends_at)}</span>
          {deal.is_indoor ? <span className="mini-tag">Indoor</span> : null}
        </div>
      </div>
      {deal.deal_price_cents !== null ? (
        <div className="price">
          {showWas(deal) ? <span className="was">{money(deal.regular_price_cents)}</span> : null}
          <span className="now">{money(deal.deal_price_cents)}</span>
        </div>
      ) : null}
    </Link>
  );
}

export function DealSkeleton() {
  return (
    <div className="deal skeleton" aria-hidden="true">
      <div className="sk sk-badge" />
      <div className="deal-mid" style={{ gap: 8 }}>
        <div className="sk" style={{ width: '45%', height: 10 }} />
        <div className="sk" style={{ width: '80%', height: 14 }} />
        <div className="sk" style={{ width: '35%', height: 10 }} />
      </div>
    </div>
  );
}

// Layered Smoky Mountain ridgelines, used behind headers.
export function Ridges({ small = false }) {
  return (
    <svg className={small ? 'ridges ridges-sm' : 'ridges'} viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 70 C40 40 70 55 100 38 S160 20 200 42 S270 30 310 48 S370 34 400 44 L400 120 L0 120Z" fill="rgba(255,255,255,.06)" />
      <path d="M0 88 C50 66 80 80 120 64 S190 58 230 74 S300 60 340 76 S380 70 400 72 L400 120 L0 120Z" fill="rgba(255,255,255,.07)" />
      <path d="M0 104 C60 90 100 100 150 92 S230 88 280 98 S360 90 400 96 L400 120 L0 120Z" fill="rgba(0,0,0,.10)" />
    </svg>
  );
}

export function TabBar({ active }) {
  return (
    <nav className="tabbar" aria-label="Main">
      <Link href="/" className={`tab ${active === 'deals' ? 'on' : ''}`}><Icon name="tag" size={22} />Deals</Link>
      <Link href="/explore" className={`tab ${active === 'explore' ? 'on' : ''}`}><Icon name="search" size={22} />Explore</Link>
      <Link href="/saved" className={`tab ${active === 'saved' ? 'on' : ''}`}><Icon name="bookmark" size={22} />Saved</Link>
    </nav>
  );
}

export function PreviewBar() {
  return <div className="preview-bar">Preview version · sample deals for testing</div>;
}

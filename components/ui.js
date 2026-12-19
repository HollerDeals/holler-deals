'use client';
import Link from 'next/link';
import { money, timeLeft, endsSoon, CATEGORY_COLORS } from '@/lib/util';

export function LogoMark({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="10" fill="#C2410C" />
      <path d="M6 24 L13 13 L17 19 L21 12 L28 24 Z" fill="#fff" />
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
  }[name];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p}</svg>
  );
}

export function Badge({ deal, size }) {
  const bg = CATEGORY_COLORS[deal.businesses?.category || deal.category] || '#C2410C';
  const style = size ? { width: size, height: size } : undefined;
  return (
    <div className="badge" style={{ background: bg, ...style }}>
      {deal.badge}
      {deal.badge_sub ? <small>{deal.badge_sub}</small> : null}
    </div>
  );
}

export function DealCard({ deal }) {
  const soon = endsSoon(deal.ends_at);
  return (
    <Link href={`/deal/${deal.id}`} className="deal">
      <Badge deal={deal} />
      <div className="deal-mid">
        <div className="biz">{deal.businesses?.name}</div>
        <div className="deal-title">{deal.title}</div>
        <div className="meta">
          {deal.is_indoor ? 'Indoor · ' : ''}
          <span className={soon ? 'urgent' : ''}>{timeLeft(deal.ends_at)}</span>
        </div>
      </div>
      {deal.deal_price_cents !== null ? (
        <div className="price">
          {deal.regular_price_cents ? <span className="was">{money(deal.regular_price_cents)}</span> : null}
          <span className="now">{money(deal.deal_price_cents)}</span>
        </div>
      ) : null}
    </Link>
  );
}

export function TabBar({ active }) {
  return (
    <nav className="tabbar" aria-label="Main">
      <Link href="/" className={`tab ${active === 'deals' ? 'on' : ''}`}><Icon name="tag" size={22} />Deals</Link>
      <Link href="/saved" className={`tab ${active === 'saved' ? 'on' : ''}`}><Icon name="bookmark" size={22} />Saved</Link>
    </nav>
  );
}

export function PreviewBar() {
  return <div className="preview-bar">Preview version · sample deals for testing</div>;
}

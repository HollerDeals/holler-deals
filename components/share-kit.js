'use client';
// "Share your deal": everything an owner needs to post a deal to their own followers in a minute.
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { money } from '@/lib/util';

export function ShareKit({ deal, businessName, onClose }) {
  const url = `https://hollerdeals.com/deal/${deal.id}`;
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState('');
  useEffect(() => { QRCode.toDataURL(url, { margin: 1, width: 600, color: { dark: '#15231B', light: '#ffffff' } }).then(setQr); }, [url]);
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const endDate = new Date(deal.ends_at);
  const sameDay = endDate.toDateString() === new Date().toDateString();
  const ends = endDate.toLocaleString('en-US', sameDay ? { hour: 'numeric', minute: '2-digit' } : { weekday: 'long', hour: 'numeric', minute: '2-digit' });
  const price = deal.deal_price_cents != null ? ` (${money(deal.deal_price_cents)})` : '';
  const posts = [
    ['Facebook or Instagram', `🔥 ${deal.title}${price} at ${businessName}, ${sameDay ? 'today only, ' : ''}until ${ends}! Only ${deal.coupon_limit} coupons. Grab yours free on your phone, no app needed: ${url}`],
    ['Text or group chat', `${deal.title} at ${businessName} until ${ends}. Free coupon here: ${url}`],
    ['Short (for stories)', `${deal.badge} ${(deal.badge_sub || '').toLowerCase()} ${sameDay ? 'today ' : ''}at ${businessName} 👉 ${url}`.replace(/\s+/g, ' ')],
  ];

  async function copy(text, label) {
    try { await navigator.clipboard.writeText(text); setCopied(label); setTimeout(() => setCopied(''), 1800); } catch { /* clipboard blocked */ }
  }
  async function nativeShare() {
    try { await navigator.share({ title: deal.title, text: posts[1][1], url }); } catch { /* cancelled */ }
  }

  return (
    <div className="drawer-wrap" role="dialog" aria-modal="true" aria-label="Share your deal">
      <div className="drawer-scrim" onClick={onClose} />
      <aside className="drawer share-kit">
        <header className="drawer-head"><h2>Share your deal</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><span aria-hidden="true">×</span></button></header>
        <div className="drawer-body">
          <p className="sub" style={{ margin: 0 }}>Your own followers are the fastest first claims. Post one of these, or show the code at the counter.</p>
          <div className="sk-link">
            <input readOnly value={url} aria-label="Deal link" onFocus={(e) => e.target.select()} />
            <button type="button" className="btn btn-orange btn-sm" onClick={() => copy(url, 'link')}>{copied === 'link' ? 'Copied' : 'Copy link'}</button>
            {typeof navigator !== 'undefined' && navigator.share ? <button type="button" className="btn btn-ghost btn-sm" onClick={nativeShare}>Share…</button> : null}
          </div>
          {posts.map(([label, text]) => (
            <div key={label} className="sk-post">
              <div className="sk-post-head"><b>{label}</b><button type="button" className="link-sm" onClick={() => copy(text, label)}>{copied === label ? 'Copied' : 'Copy'}</button></div>
              <p>{text}</p>
            </div>
          ))}
          {qr ? (
            <div className="sk-qr">
              <img src={qr} alt={`QR code for ${deal.title}`} width={160} height={160} />
              <div><b>QR code</b><span>Put it on your screen at the counter or in a story. It opens this deal.</span><a className="btn btn-ghost btn-sm" href={qr} download={`holler-deal-${deal.id.slice(0, 6)}.png`}>Download</a></div>
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

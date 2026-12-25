'use client';
// Under the coupon: get there, bring your group, keep Holler handy, and know exactly how to use it.
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Icon } from '@/components/ui';

const SEEN_KEY = 'holler_install_hint_v1';

function isStandalone() {
  try { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch { return false; }
}
function isIos() {
  try { return /iphone|ipad|ipod/i.test(window.navigator.userAgent); } catch { return false; }
}

export function CouponExtras({ claim }) {
  const [address, setAddress] = useState('');
  const [shared, setShared] = useState('');
  const [installEvt, setInstallEvt] = useState(null);
  const [showInstall, setShowInstall] = useState(false);
  const [iosHelp, setIosHelp] = useState(false);

  // The deal's address, for directions (falls back to the business name).
  useEffect(() => {
    if (!claim?.deal_id) return;
    supabase.from('deals').select('businesses(address)').eq('id', claim.deal_id).maybeSingle()
      .then(({ data }) => { if (data?.businesses?.address) setAddress(data.businesses.address); });
  }, [claim?.deal_id]);

  // Offer "add to home screen" once, so the coupon is one tap away for the rest of the trip.
  useEffect(() => {
    if (isStandalone()) return undefined;
    let seen = false;
    try { seen = localStorage.getItem(SEEN_KEY) === '1'; } catch { /* storage off */ }
    if (seen) return undefined;
    if (isIos()) { setShowInstall(true); return undefined; }
    const onPrompt = (e) => { e.preventDefault(); setInstallEvt(e); setShowInstall(true); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  function dismissInstall() {
    setShowInstall(false);
    try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* storage off */ }
  }

  async function install() {
    if (installEvt) {
      installEvt.prompt();
      try { await installEvt.userChoice; } catch { /* ignore */ }
      dismissInstall();
    } else {
      setIosHelp(true);
    }
  }

  const place = address || `${claim.business_name}, Sevier County, TN`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}`;
  const dealUrl = typeof window !== 'undefined' ? `${window.location.origin}/deal/${claim.deal_id}` : `https://hollerdeals.com/deal/${claim.deal_id}`;

  async function share() {
    const text = `${claim.title} at ${claim.business_name}. Grab your own coupon on Holler:`;
    try {
      if (navigator.share) { await navigator.share({ title: claim.title, text, url: dealUrl }); setShared('Sent'); return; }
      await navigator.clipboard.writeText(`${text} ${dealUrl}`);
      setShared('Link copied');
    } catch { /* cancelled */ }
    setTimeout(() => setShared(''), 2200);
  }

  const redeemed = Boolean(claim.redeemed_at);
  const minsLeft = claim.ends_at ? (new Date(claim.ends_at).getTime() - Date.now()) / 60000 : 0;
  const remindUrl = `/remind?${new URLSearchParams({ t: claim.title || '', b: claim.business_name || '', e: claim.ends_at || '', c: claim.code || '', a: address || '' }).toString()}`;

  return (
    <div className="cx">
      {!redeemed ? (
        <div className="cx-actions">
          <a className="cx-btn" href={directions} target="_blank" rel="noopener noreferrer"><Icon name="pin" size={18} width={2.2} />Directions</a>
          <button type="button" className="cx-btn" onClick={share}><Icon name="users" size={18} width={2.2} />{shared || 'Share with group'}</button>
          {minsLeft > 75 ? <a className="cx-btn cx-wide" href={remindUrl}><Icon name="clock" size={18} width={2.2} />Remind me before it expires</a> : null}
        </div>
      ) : null}

      {!redeemed ? (
        <details className="cx-how">
          <summary>How to use this coupon</summary>
          <ol>
            <li>Go to {claim.business_name} before the coupon expires.</li>
            <li>Show this screen at the counter. Staff type the 4-letter code or scan the QR.</li>
            <li>Pay the deal price. Each coupon works once, and everyone in your group can claim their own.</li>
          </ol>
        </details>
      ) : null}

      {showInstall ? (
        <div className="cx-install" role="region" aria-label="Add Holler to your home screen">
          <span className="cx-install-i"><Icon name="bolt" size={18} color="#fff" width={2.4} /></span>
          <div className="cx-install-t">
            <b>Keep Holler on your home screen</b>
            <span>{iosHelp ? 'Tap the Share button in Safari, then “Add to Home Screen.”' : 'Your coupons and new deals, one tap away for the rest of your trip.'}</span>
          </div>
          {!iosHelp ? <button type="button" className="cx-install-go" onClick={install}>Add</button> : null}
          <button type="button" className="cx-install-x" onClick={dismissInstall} aria-label="Not now">×</button>
        </div>
      ) : null}
    </div>
  );
}

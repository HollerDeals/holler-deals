'use client';

export function money(cents) {
  if (cents === null || cents === undefined) return '';
  const dollars = cents / 100;
  return dollars % 1 === 0 ? `$${dollars.toLocaleString('en-US')}` : `$${dollars.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function timeLeft(endsAt, now = Date.now()) {
  const ms = new Date(endsAt).getTime() - now;
  if (ms <= 0) return 'Ended';
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `Ends in ${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Ends in ${hours}h ${mins % 60}m`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'Ends tomorrow' : `Ends in ${days} days`;
}

export function endsSoon(endsAt, hours = 6) {
  return new Date(endsAt).getTime() - Date.now() < hours * 3600 * 1000;
}

export function formatTime(ts) {
  return new Date(ts).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
}

// A random id kept on the visitor's phone, so their claimed coupons follow them without an account.
export function visitorToken() {
  if (typeof window === 'undefined') return null;
  try {
    let t = localStorage.getItem('holler_visitor');
    if (!t) {
      t = crypto.randomUUID();
      localStorage.setItem('holler_visitor', t);
    }
    return t;
  } catch {
    return crypto.randomUUID();
  }
}

export function partnerSlug() {
  try { return localStorage.getItem('holler_partner'); } catch { return null; }
}

export function setPartnerSlug(slug) {
  try { localStorage.setItem('holler_partner', slug); } catch {}
}

export const CATEGORY_COLORS = {
  Attraction: '#C2410C',
  Restaurant: '#8A5A12',
  Show: '#5B3A8C',
  Outdoors: '#2F6F7E',
  Shop: '#7A3E2A',
};

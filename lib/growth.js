// Visitor "pass it on" links and group plans. Everything lives on the visitor's phone; no account needed.
import { supabase } from '@/lib/supabase';

const MINE = 'holler_my_ref';
const CAME = 'holler_came_from';

// This visitor's own share code, made once.
export function myRef() {
  try {
    let r = localStorage.getItem(MINE);
    if (!r) {
      r = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
      localStorage.setItem(MINE, r);
    }
    return r;
  } catch { return ''; }
}

export const shareLink = (path = '/') => `https://hollerdeals.com${path}${path.includes('?') ? '&' : '?'}ref=${myRef()}`;

// On any page: if the address carries someone's ?ref=, remember it for 14 days and count the visit once.
export function captureRef() {
  try {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (!ref || !/^[a-z0-9]{6,12}$/.test(ref) || ref === localStorage.getItem(MINE)) return;
    const prev = JSON.parse(localStorage.getItem(CAME) || 'null');
    if (prev?.ref === ref) return;
    localStorage.setItem(CAME, JSON.stringify({ ref, at: Date.now() }));
    supabase.rpc('record_ref', { p_ref: ref, p_kind: 'visit' });
  } catch { /* storage off */ }
}

// After a claim: credit the friend whose link brought this visitor (within 14 days).
export function creditRefClaim() {
  try {
    const came = JSON.parse(localStorage.getItem(CAME) || 'null');
    if (came?.ref && Date.now() - came.at < 14 * 86400000) supabase.rpc('record_ref', { p_ref: came.ref, p_kind: 'claim' });
  } catch { /* storage off */ }
}

// The visitor's group plan: a short list of deal ids they want to do together.
const PLAN = 'holler_plan';
export function getPlan() {
  try { return JSON.parse(localStorage.getItem(PLAN) || '[]'); } catch { return []; }
}
export function togglePlan(id) {
  const list = getPlan();
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id].slice(-12);
  try { localStorage.setItem(PLAN, JSON.stringify(next)); } catch { /* storage off */ }
  window.dispatchEvent(new Event('holler:plan'));
  return next.includes(id);
}

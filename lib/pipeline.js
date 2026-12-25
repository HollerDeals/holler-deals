// Shared sign-up pipeline rules: stages and who needs a nudge.
export const DAY = 86400000;
export const localDay = (d) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T12:00:00`) : d);
export const daysSince = (ts) => (ts ? Math.floor((Date.now() - new Date(ts).getTime()) / DAY) : null);

export const STAGES = [
  { key: 'account_only', name: 'Account only', hint: 'Made an account, never set up a business', next: 'Finish setting up', color: '#8A8F8B' },
  { key: 'registered', name: 'Signed up', hint: 'Business created, no deal posted yet', next: 'Post a first deal', color: '#F59F00' },
  { key: 'posted', name: 'Posted', hint: 'Has posted, no claims yet', next: 'Get a first claim', color: '#4C6EF5' },
  { key: 'claimed', name: 'Claims', hint: 'Visitors claimed, none redeemed yet', next: 'Redeem a coupon', color: '#AE3EC9' },
  { key: 'activated', name: 'Brought visitors', hint: 'At least one coupon redeemed', next: 'Pick a plan', color: '#E8326A' },
  { key: 'committed', name: 'Plan picked', hint: 'Chose the plan they’ll keep', next: 'Add a card', color: '#1F9A5B' },
];

export function stageOf(r) {
  if (!r.business_id) return 'account_only';
  if (r.tier) return 'committed';
  if (r.redemptions > 0) return 'activated';
  if (r.claims > 0) return 'claimed';
  if (r.deals_posted > 0) return 'posted';
  return 'registered';
}

// Why this business needs attention, if it does.
export function stuck(r) {
  const age = daysSince(r.created_at);
  const seen = daysSince(r.last_sign_in_at);
  const lastDeal = daysSince(r.last_deal_at);
  if (!r.business_id && age >= 2) return `Signed up ${age} days ago and never finished`;
  if (r.business_id && !r.deals_posted && age >= 3) return `${age} days without a first deal`;
  if (r.deals_posted && !r.live_now && lastDeal !== null && lastDeal >= 14) return `No new deal in ${lastDeal} days`;
  if (seen !== null && seen >= 21) return `Hasn’t signed in for ${seen} days`;
  return null;
}

// Turns a raw pipeline row (from admin_pipeline) into numbers plus stage, stuck reason and follow-up due.
export function enrich(r) {
  const n = { ...r, deals_posted: Number(r.deals_posted || 0), claims: Number(r.claims || 0), redemptions: Number(r.redemptions || 0), live_now: Number(r.live_now || 0) };
  return { ...n, stage: stageOf(n), stuck: stuck(n), due: !!(r.next_followup_at && localDay(r.next_followup_at) <= new Date()) };
}

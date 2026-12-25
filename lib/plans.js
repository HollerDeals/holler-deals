// One source of truth for Holler's plans, used by the pricing page and the owner portal.
export const FOUNDING_FREE_UNTIL = 'April 30, 2027';
export const BILLING_STARTS = 'May 1, 2027';
export const FOUNDING_DISCOUNT = 0.4;

export const PLANS = [
  {
    key: 'trailhead', name: 'Trailhead', price: 99, liveLimit: 1, for: 'Restaurants, shops and smaller attractions',
    features: ['1 live deal at a time, as many as you like each month', 'Your photo on every deal', 'Dashboard and redeem screen', 'Monthly results report'],
  },
  {
    key: 'ridge', name: 'Ridge', price: 139, liveLimit: 3, popular: true, for: 'Most attractions, shows and busy restaurants',
    features: ['Up to 3 live deals at once', 'Photo gallery and description', 'Scheduled and repeating deals', 'Listed ahead of businesses not on Holler', 'Results by hour and day'],
  },
  {
    key: 'summit', name: 'Summit', price: 249, liveLimit: Infinity, for: 'Big attractions and businesses with more than one location',
    features: ['Everything in Ridge', 'Unlimited live deals', 'Multiple locations and staff logins', 'Results by visitor type and where they found you', 'A monthly check-in call'],
  },
];

export const planByKey = (k) => PLANS.find((p) => p.key === k);
export const foundingPrice = (p) => Math.round(p.price * (1 - FOUNDING_DISCOUNT));

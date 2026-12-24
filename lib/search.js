// Forgiving search: "go kart", "go-kart", "gokarts" and "Go Karts" all match each other.
// Ignores case, punctuation and word order, handles simple plurals, common nicknames, and small typos.

// Words people use for the same thing. Each group is searched as one idea.
const SYNONYMS = [
  ['gokart', 'kart', 'karts', 'raceway', 'speedway'],
  ['minigolf', 'putt', 'puttputt'],
  ['zipline', 'zip', 'canopy'],
  ['coaster', 'rollercoaster', 'alpine'],
  ['bbq', 'barbecue', 'barbeque', 'smokehouse'],
  ['pancake', 'pancakes', 'breakfast', 'brunch', 'waffle', 'waffles'],
  ['food', 'eat', 'restaurant', 'dining', 'dinner', 'lunch'],
  ['show', 'theater', 'theatre'],
  ['dinnershow', 'dinnertheater'],
  ['fudge', 'candy', 'sweets', 'dessert', 'icecream'],
  ['kids', 'kid', 'family', 'children'],
  ['rain', 'rainy', 'indoor', 'indoors'],
  ['hike', 'hiking', 'trail', 'trails', 'outdoors'],
  ['horse', 'horseback', 'trailride'],
  ['aquarium', 'fish', 'sharks', 'penguins'],
  ['arcade', 'arcades'],
  ['lasertag', 'laser'],
  ['shop', 'shopping', 'store', 'outlet', 'outlets'],
  ['coffee', 'cafe', 'espresso'],
  ['pizza', 'pizzeria'],
];

// Phrases that should be read as one word before splitting.
const JOIN = [
  [/\bgo\s+karts?\b/g, 'gokart'],
  [/\bmini\s+golf\b/g, 'minigolf'],
  [/\bputt\s+putt\b/g, 'puttputt'],
  [/\bzip\s+lines?\b/g, 'zipline'],
  [/\broller\s+coasters?\b/g, 'rollercoaster'],
  [/\bice\s+cream\b/g, 'icecream'],
  [/\blaser\s+tag\b/g, 'lasertag'],
  [/\bdinner\s+shows?\b/g, 'dinnershow'],
  [/\bdinner\s+theat(er|re)s?\b/g, 'dinnertheater'],
  [/\bsupper\s+shows?\b/g, 'supper'],
  [/\btrail\s+rides?\b/g, 'trailride'],
];

const STOP = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'in', 'at', 'to', 'for', 'near', 'me', 'with', 'tn']);

export function normalize(text = '') {
  let s = String(text).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  s = s.replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  JOIN.forEach(([re, word]) => { s = s.replace(re, word); });
  return s;
}

// Light stemming: karts → kart, tours → tour, activities → activity.
function stem(w) {
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 3 && w.endsWith('es') && /(ch|sh|x|s)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

function words(text) {
  return normalize(text).split(' ').filter((w) => w && !STOP.has(w)).map(stem);
}

const GROUP = new Map();
SYNONYMS.forEach((g) => { const set = new Set(g.map(stem)); set.forEach((w) => GROUP.set(w, set)); });

// At most one typo (insert, delete, swap or change) for longer words.
function closeEnough(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const restA = a.slice(i + 1);
  const restB = b.slice(i + 1);
  return restA === restB // changed letter
    || a.slice(i + 1) === b.slice(i) // extra letter in a
    || a.slice(i) === b.slice(i + 1) // extra letter in b
    || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)); // swapped letters
}

function termMatches(term, hayWords, hayJoined) {
  const options = GROUP.get(term) || new Set([term]);
  for (const t of options) {
    if (t.length >= 4 && hayJoined.includes(t)) return true; // also catches "gokart" inside "gokarts", and partial words as you type
    if (hayWords.some((w) => w.startsWith(t) || closeEnough(t, w))) return true;
  }
  return false;
}

// Build a matcher once per query; call it with each item's searchable text.
export function makeMatcher(query) {
  const terms = words(query);
  if (!terms.length) return () => true;
  return (text) => {
    const hayWords = words(text);
    const hayJoined = hayWords.join('');
    return terms.every((t) => termMatches(t, hayWords, hayJoined));
  };
}

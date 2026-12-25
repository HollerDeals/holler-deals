// Places a visitor follows, kept on their own phone (no account). Holds business ids and names.
const KEY = 'holler_follows';
export function getFollows() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
export function isFollowing(id) { return getFollows().some((f) => f.id === id); }
export function toggleFollow(id, name) {
  const list = getFollows();
  const next = list.some((f) => f.id === id) ? list.filter((f) => f.id !== id) : [...list, { id, name }].slice(-50);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage off */ }
  window.dispatchEvent(new Event('holler:follows'));
  return next.some((f) => f.id === id);
}

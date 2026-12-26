// Search engines read this list of pages. Live deals are added so each one can show up in search.
import { typeSlug } from '@/lib/towns';

export const revalidate = 3600;
const TOWNS = { 'Pigeon Forge': 'pigeon-forge', Gatlinburg: 'gatlinburg', Sevierville: 'sevierville' };

const BASE = 'https://hollerdeals.com';
const SUPABASE_URL = 'https://hkhyhnrxqtllpqasikyz.supabase.co';
const KEY = 'sb_publishable_0rhGYC6tbJUZoj3Q_npz4A_PyS5GmwL';

export default async function sitemap() {
  const now = new Date();
  const pages = [
    { url: `${BASE}/`, changeFrequency: 'hourly', priority: 1 },
    { url: `${BASE}/explore`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE}/things-to-do/pigeon-forge`, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${BASE}/things-to-do/gatlinburg`, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${BASE}/things-to-do/sevierville`, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${BASE}/guides/rainy-day`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${BASE}/guides/with-kids`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${BASE}/guides/date-night`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${BASE}/about`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/help`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/for-business`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${BASE}/overview`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${BASE}/terms`, changeFrequency: 'yearly', priority: 0.2 },
  ].map((p) => ({ ...p, lastModified: now }));

  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/deals?select=id,created_at&status=eq.live&ends_at=gt.${now.toISOString()}&limit=500`,
      { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, next: { revalidate: 3600 } },
    );
    if (res.ok) {
      const deals = await res.json();
      for (const d of deals) pages.push({ url: `${BASE}/deal/${d.id}`, lastModified: new Date(d.created_at), changeFrequency: 'hourly', priority: 0.7 });
    }
  } catch {
    // Keep the main pages even if deals can't be fetched.
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/directory?select=slug,town,subcategory,updated_at&is_active=eq.true&slug=not.is.null&limit=1000`,
      { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, next: { revalidate: 3600 } });
    if (res.ok) {
      const rows = await res.json();
      const types = {};
      rows.forEach((p) => { const t = TOWNS[p.town]; if (t && p.subcategory) { const k = `${t}/${typeSlug(p.subcategory)}`; types[k] = (types[k] || 0) + 1; } });
      Object.entries(types).filter(([, n]) => n >= 2).forEach(([k]) => pages.push({ url: `${BASE}/things-to-do/${k}`, lastModified: now, changeFrequency: 'daily', priority: 0.7 }));
      for (const p of rows) pages.push({ url: `${BASE}/places/${p.slug}`, lastModified: p.updated_at ? new Date(p.updated_at) : now, changeFrequency: 'daily', priority: 0.6 });
    }
  } catch {
    // Keep the rest of the list if places can't be fetched.
  }
  return pages;
}

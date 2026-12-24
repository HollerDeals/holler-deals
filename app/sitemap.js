// Search engines read this list of pages. Live deals are added so each one can show up in search.
export const revalidate = 3600;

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
  return pages;
}

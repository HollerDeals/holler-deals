// The picture a shared place link shows.
import { ogCard, OG_SIZE } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'A Smokies place on Holler';
export const revalidate = 3600;

const SUPABASE_URL = 'https://hkhyhnrxqtllpqasikyz.supabase.co';
const KEY = 'sb_publishable_0rhGYC6tbJUZoj3Q_npz4A_PyS5GmwL';

export default async function Image({ params }) {
  const { slug } = await params;
  let p = null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/directory?select=name,town,subcategory&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, next: { revalidate: 3600 } });
    [p] = res.ok ? await res.json() : [];
  } catch { /* generic card */ }
  return ogCard({ eyebrow: p?.subcategory || 'Smokies place', title: p?.name || 'Things to do in the Smokies', sub: p?.town ? `${p.town}, Tennessee` : 'Pigeon Forge · Gatlinburg · Sevierville', foot: 'hollerdeals.com · Live deals and directions' });
}

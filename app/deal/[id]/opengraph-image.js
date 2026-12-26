// The picture a shared deal link shows in texts, group chats and social apps.
import { ogCard, OG_SIZE } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'A live deal on Holler';
export const revalidate = 300;

const SUPABASE_URL = 'https://hkhyhnrxqtllpqasikyz.supabase.co';
const KEY = 'sb_publishable_0rhGYC6tbJUZoj3Q_npz4A_PyS5GmwL';

export default async function Image({ params }) {
  const { id } = await params;
  let d = null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/deals?select=title,badge,badge_sub,businesses(name,address)&id=eq.${encodeURIComponent(id)}&limit=1`,
      { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, next: { revalidate: 300 } });
    [d] = res.ok ? await res.json() : [];
  } catch { /* fall through to the generic card */ }
  if (!d) return ogCard({ eyebrow: 'Live Smokies deals', title: 'Live deals in Pigeon Forge, Gatlinburg and Sevierville', sub: 'Claim on your phone, show it at the counter' });
  return ogCard({ eyebrow: 'Live deal', badge: d.badge, badgeSub: d.badge_sub, title: d.title, sub: d.businesses?.name });
}

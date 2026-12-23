// Gives each deal its own title and preview, so a shared link shows the deal (in texts, Facebook, search).
const SUPABASE_URL = 'https://hkhyhnrxqtllpqasikyz.supabase.co';
const KEY = 'sb_publishable_0rhGYC6tbJUZoj3Q_npz4A_PyS5GmwL';

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/deals?select=title,badge,businesses(name,address)&id=eq.${encodeURIComponent(id)}&limit=1`,
      { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, next: { revalidate: 300 } },
    );
    const [deal] = res.ok ? await res.json() : [];
    if (!deal) return { title: 'Deal' };
    const biz = deal.businesses?.name;
    const title = biz ? `${deal.title} at ${biz}` : deal.title;
    const description = `${deal.badge ? `${deal.badge}: ` : ''}${deal.title}${biz ? ` at ${biz}` : ''}. Claim it on your phone with Holler and show it at the counter.`;
    return {
      title,
      description,
      openGraph: { title: `${title} · Holler Deals`, description },
      alternates: { canonical: `/deal/${id}` },
    };
  } catch {
    return { title: 'Deal' };
  }
}

export default function DealLayout({ children }) {
  return children;
}

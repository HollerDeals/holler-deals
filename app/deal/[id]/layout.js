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

// Offer details search engines can read (price, business, end time), for richer results.
async function offerJson(id) {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/deals?select=id,title,deal_price_cents,regular_price_cents,starts_at,ends_at,businesses(name,address,category)&id=eq.${encodeURIComponent(id)}&limit=1`,
      { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, next: { revalidate: 300 } },
    );
    const [d] = res.ok ? await res.json() : [];
    if (!d) return null;
    const offer = {
      '@context': 'https://schema.org',
      '@type': 'Offer',
      name: d.title,
      url: `https://hollerdeals.com/deal/${d.id}`,
      availabilityStarts: d.starts_at,
      availabilityEnds: d.ends_at,
      validThrough: d.ends_at,
      availability: 'https://schema.org/LimitedAvailability',
      seller: { '@type': 'LocalBusiness', name: d.businesses?.name, address: d.businesses?.address },
    };
    if (d.deal_price_cents !== null) { offer.price = (d.deal_price_cents / 100).toFixed(2); offer.priceCurrency = 'USD'; }
    return JSON.stringify(offer).replace(/</g, '\\u003c');
  } catch {
    return null;
  }
}

export default async function DealLayout({ children, params }) {
  const { id } = await params;
  const json = await offerJson(id);
  return (
    <>
      {children}
      {json ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} /> : null}
    </>
  );
}

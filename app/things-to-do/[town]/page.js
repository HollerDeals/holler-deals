// Town landing pages for search: "things to do in Pigeon Forge today", with the town's live deals and places.
// Rendered on the server and refreshed every 5 minutes, so search engines see current deals.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SkyScene } from '@/components/scene';
import { SiteFooter, TopNav } from '@/components/site';
import { LiveTiles } from '@/components/deals';
import { typeSlug } from '@/lib/towns';

export const revalidate = 300;
export const dynamicParams = false;

const SUPABASE_URL = process.env.HOLLER_REST_OVERRIDE || 'https://hkhyhnrxqtllpqasikyz.supabase.co';
const KEY = 'sb_publishable_0rhGYC6tbJUZoj3Q_npz4A_PyS5GmwL';

const TOWNS = {
  'pigeon-forge': {
    name: 'Pigeon Forge',
    blurb: 'Go-karts, dinner shows, pancake houses and the Parkway’s rides, all a few minutes apart.',
    rainy: 'Rainy day? Pigeon Forge is packed with indoor fun: mini golf, arcades, museums and shows.',
  },
  gatlinburg: {
    name: 'Gatlinburg',
    blurb: 'The walkable mountain town at the entrance to the national park, with sky lifts, aquariums and fudge on every corner.',
    rainy: 'Rainy day? Gatlinburg’s downtown strip is packed with indoor attractions and restaurants within a short walk.',
  },
  sevierville: {
    name: 'Sevierville',
    blurb: 'Big attractions, outlet shopping and easy parking, just down the road from Pigeon Forge.',
    rainy: 'Rainy day? Sevierville’s indoor attractions and outlet shopping keep the day going.',
  },
};

const CATS = [
  ['Attraction', 'Attractions'],
  ['Restaurant', 'Places to eat'],
  ['Show', 'Shows'],
  ['Outdoors', 'Outdoors'],
  ['Shop', 'Shops'],
];

export function generateStaticParams() {
  return Object.keys(TOWNS).map((town) => ({ town }));
}

async function rest(path) {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
      next: { revalidate: 300 },
    });
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }) {
  const { town } = await params;
  const t = TOWNS[town];
  if (!t) return {};
  return {
    title: `Things to do in ${t.name} today: live deals`,
    description: `Live deals on things to do in ${t.name}, TN right now: attractions, restaurants and shows. Claim a coupon on your phone and show it at the counter. Free, no app.`,
    alternates: { canonical: `/things-to-do/${town}` },
    openGraph: { title: `Things to do in ${t.name} today · Holler Deals`, description: `Live deals in ${t.name} right now. Claim on your phone, show it at the counter.` },
  };
}

export default async function TownPage({ params }) {
  const { town } = await params;
  const t = TOWNS[town];
  if (!t) notFound();

  const now = new Date().toISOString();
  const [deals, places] = await Promise.all([
    rest(`deals?select=id,title,badge,badge_sub,regular_price_cents,deal_price_cents,is_indoor,starts_at,ends_at,businesses(name,category,address,photo_path)&status=eq.live&starts_at=lte.${now}&ends_at=gt.${now}&order=ends_at.asc&limit=200`),
    rest(`directory?select=id,slug,name,category,subcategory,website,business_id&is_active=eq.true&town=eq.${encodeURIComponent(t.name)}&order=name.asc&limit=400`),
  ]);
  const townDeals = deals.filter((d) => (d.businesses?.address || '').toLowerCase().includes(t.name.toLowerCase()));
  const indoorCount = townDeals.filter((d) => d.is_indoor).length;
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/New_York' });
  const others = Object.entries(TOWNS).filter(([slug]) => slug !== town);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Live deals in ${t.name}, TN`,
    itemListElement: townDeals.slice(0, 20).map((d, i) => ({
      '@type': 'ListItem', position: i + 1, url: `https://hollerdeals.com/deal/${d.id}`, name: `${d.title} at ${d.businesses?.name || ''}`.trim(),
    })),
  };

  return (
    <div className="site">
      <header className="page-hero town-hero">
        <SkyScene height={220} />
        <TopNav />
        <div className="wrap town-hero-inner">
          <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Holler</Link><span>›</span><span>{t.name}</span></nav>
          <div className="eyebrow light">{today}</div>
          <h1>Things to do in {t.name} today</h1>
          <p>{t.blurb} Here’s what’s on sale right now, posted by local businesses that have room for you.</p>
          <div className="town-stats">
            <span><b>{townDeals.length}</b> {townDeals.length === 1 ? 'deal' : 'deals'} live now</span>
            <span><b>{places.length}</b> places to explore</span>
            <span><b>Free</b> · no app to download</span>
          </div>
        </div>
      </header>

      <main className="wrap town-main">
        <section>
          <div className="shead">
            <div><h2><i className="live-dot" />Live deals in {t.name}</h2><p>Claim on your phone, then show it at the counter. Deals end when the clock runs out or the coupons are gone.</p></div>
            <Link href="/" className="linkbtn">All Smokies deals →</Link>
          </div>
          {townDeals.length ? (
            <LiveTiles deals={townDeals} />
          ) : (
            <div className="town-empty">
              <b>No live deals in {t.name} this minute.</b>
              <span>Businesses post new deals all day, especially in the afternoon. Check the <Link href="/">home page</Link> for deals across all three towns.</span>
            </div>
          )}
          {indoorCount ? <p className="town-rain">{t.rainy} {indoorCount} indoor {indoorCount === 1 ? 'deal is' : 'deals are'} live right now.</p> : <p className="town-rain">{t.rainy}</p>}
        </section>

        <section className="town-places">
          <div className="shead"><div><h2>Places in {t.name}</h2><p>Every attraction, restaurant and show we list in town, A to Z. Places with a live deal show up above.</p></div>
            <Link href="/explore?view=map" className="linkbtn">See the map →</Link></div>
          <div className="town-cats">
            {CATS.map(([cat, label]) => {
              const list = places.filter((p) => p.category === cat).sort((a, b) => (a.business_id ? 0 : 1) - (b.business_id ? 0 : 1));
              if (!list.length) return null;
              return (
                <div key={cat} className="town-cat">
                  <h3>{label} <small>{list.length}</small></h3>
                  <div className="type-chips">
                    {Object.entries(list.reduce((m, p) => { if (p.subcategory) m[p.subcategory] = (m[p.subcategory] || 0) + 1; return m; }, {}))
                      .filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 6)
                      .map(([sub, n]) => <Link key={sub} href={`/things-to-do/${town}/${typeSlug(sub)}`}>{sub} · {n}</Link>)}
                  </div>
                  <ul>
                    {list.map((p) => (
                      <li key={p.id}>
                        {p.slug ? <Link href={`/places/${p.slug}`}>{p.name}</Link> : <span>{p.name}</span>}
                        {p.business_id ? <em className="on-holler">On Holler</em> : null}
                        {p.subcategory ? <small>{p.subcategory}</small> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <section className="town-more">
          <div>
            <h2>Heading somewhere else today?</h2>
            <div className="town-links">
              {others.map(([slug, o]) => <Link key={slug} href={`/things-to-do/${slug}`} className="btn btn-ghost">Things to do in {o.name}</Link>)}
            </div>
          </div>
          <div className="town-biz">
            <b>Own a business in {t.name}?</b>
            <span>Post a deal when you’re slow and visitors in town see it in minutes.</span>
            <Link href="/for-business" className="btn btn-orange btn-sm">See how Holler works</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </div>
  );
}

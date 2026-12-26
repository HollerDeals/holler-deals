// One page for every place in the directory: what it is, where it is, any live Holler deal there,
// and what's nearby. Rendered on the server for search, refreshed every 10 minutes.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SkyScene } from '@/components/scene';
import { SiteFooter, TopNav } from '@/components/site';
import { LiveTiles } from '@/components/deals';
import { ReportLink } from '@/components/report';
import { PlaceView } from '@/components/place-view';

export const revalidate = 600;
export const dynamicParams = true;

const SUPABASE_URL = process.env.HOLLER_REST_OVERRIDE || 'https://hkhyhnrxqtllpqasikyz.supabase.co';
const KEY = 'sb_publishable_0rhGYC6tbJUZoj3Q_npz4A_PyS5GmwL';
const TOWN_SLUG = { 'Pigeon Forge': 'pigeon-forge', Gatlinburg: 'gatlinburg', Sevierville: 'sevierville' };
const LABEL = { Attraction: 'Attraction', Restaurant: 'Restaurant', Show: 'Show', Outdoors: 'Outdoors', Shop: 'Shop' };
const SCHEMA = { Attraction: 'TouristAttraction', Restaurant: 'Restaurant', Show: 'EntertainmentBusiness', Outdoors: 'TouristAttraction', Shop: 'Store' };
const BLURB = {
  Attraction: 'an attraction',
  Restaurant: 'a place to eat',
  Show: 'a show',
  Outdoors: 'an outdoor spot',
  Shop: 'a shop',
};

async function rest(path) {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, next: { revalidate: 600 } });
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}

function miles(a, b) {
  if (a?.lat == null || b?.lat == null) return null;
  const R = 3958.8; const r = (x) => (x * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const site = (w) => (w ? (w.startsWith('http') ? w : `https://${w}`) : null);
const fmtMi = (m) => (m < 0.1 ? 'Next door' : `${m < 10 ? m.toFixed(1) : Math.round(m)} mi`);

export async function generateStaticParams() {
  const rows = await rest('directory?select=slug&is_active=eq.true&slug=not.is.null&limit=1000');
  return rows.map((r) => ({ slug: r.slug }));
}

async function getPlace(slug) {
  const rows = await rest(`directory?select=id,slug,name,town,category,subcategory,address,website,business_id,lat,lng&slug=eq.${encodeURIComponent(slug)}&is_active=eq.true&limit=1`);
  return rows[0] || null;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await getPlace(slug);
  if (!p) return {};
  const where = p.town ? `${p.town}, TN` : 'the Smokies';
  return {
    title: `${p.name} in ${where}: deals, directions and what’s nearby`,
    description: `${p.name} is ${BLURB[p.category] || 'a place to visit'} in ${where}${p.subcategory ? ` (${/^[A-Z]{2,}/.test(p.subcategory) ? p.subcategory : p.subcategory.toLowerCase()})` : ''}. See any live Holler deal, get directions, and find things to do nearby.`,
    alternates: { canonical: `/places/${p.slug}` },
    openGraph: { title: `${p.name} · Holler Deals`, description: `Live deals and things to do near ${p.name} in ${where}.` },
  };
}

export default async function PlacePage({ params }) {
  const { slug } = await params;
  const p = await getPlace(slug);
  if (!p) notFound();

  const now = new Date().toISOString();
  const viewsRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/place_views`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_slug: p.slug, p_days: 30 }), next: { revalidate: 600 } }).catch(() => null);
  const views = viewsRes?.ok ? Number(await viewsRes.json()) || 0 : 0;
  const [all, deals] = await Promise.all([
    rest('directory?select=id,slug,name,town,category,subcategory,lat,lng&is_active=eq.true&lat=not.is.null&limit=1000'),
    rest(`deals?select=id,title,badge,badge_sub,regular_price_cents,deal_price_cents,is_indoor,starts_at,ends_at,business_id,businesses(name,category,address,photo_path,directory(lat,lng))&status=eq.live&starts_at=lte.${now}&ends_at=gt.${now}&order=ends_at.asc&limit=200`),
  ]);
  const here = deals.filter((d) => p.business_id && d.business_id === p.business_id);
  const nearbyDeals = deals
    .filter((d) => d.business_id !== p.business_id)
    .map((d) => ({ d, m: miles(p, d.businesses?.directory?.[0] || d.businesses?.directory) }))
    .filter((x) => x.m !== null && x.m < 8)
    .sort((a, b) => a.m - b.m)
    .slice(0, 4)
    .map((x) => x.d);
  const nearby = all
    .filter((x) => x.id !== p.id)
    .map((x) => ({ ...x, m: miles(p, x) }))
    .filter((x) => x.m !== null)
    .sort((a, b) => a.m - b.m)
    .slice(0, 8);

  const place = p.address || `${p.name}, ${p.town || 'Sevier County'}, TN`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}`;
  const townSlug = TOWN_SLUG[p.town];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': SCHEMA[p.category] || 'LocalBusiness',
    name: p.name,
    url: `https://hollerdeals.com/places/${p.slug}`,
    ...(p.address ? { address: { '@type': 'PostalAddress', streetAddress: p.address, addressRegion: 'TN', addressCountry: 'US', ...(p.town ? { addressLocality: p.town } : {}) } } : {}),
    ...(p.lat != null ? { geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lng } } : {}),
    ...(p.website ? { sameAs: [site(p.website)] } : {}),
  };

  return (
    <div className="site">
      <header className="page-hero town-hero place-hero">
        <SkyScene height={200} />
        <TopNav />
        <div className="wrap town-hero-inner">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Holler</Link><span>›</span>
            {townSlug ? <><Link href={`/things-to-do/${townSlug}`}>{p.town}</Link><span>›</span></> : null}
            <span>{p.name}</span>
          </nav>
          <div className="eyebrow light">{LABEL[p.category] || 'Place'}{p.subcategory ? ` · ${p.subcategory}` : ''}{p.town ? ` · ${p.town}` : ''}</div>
          <h1>{p.name}</h1>
          {p.address ? <p className="place-addr">{p.address}</p> : null}
          <div className="place-actions">
            <a className="btn btn-orange btn-sm" href={directions} target="_blank" rel="noopener noreferrer">Directions</a>
            {p.website ? <a className="btn btn-glass btn-sm" href={site(p.website)} target="_blank" rel="noopener noreferrer nofollow">Website</a> : null}
            {here.length ? <span className="place-live"><i className="live-dot" />{here.length} Holler {here.length === 1 ? 'deal' : 'deals'} live now</span> : null}
          </div>
        </div>
      </header>

      <main className="wrap town-main">
        <section className="place-about">
          <p>
            <b>{p.name}</b> {p.subcategory ? `is listed under ${/^[A-Z]{2,}/.test(p.subcategory) ? p.subcategory : p.subcategory.toLowerCase()}` : `is ${BLURB[p.category] || 'a place to visit'}`}{p.town ? ` in ${p.town}` : ''}{p.address ? `, at ${p.address}` : ''}.{' '}
            {here.length ? 'They have a Holler deal live right now, below.' : p.business_id ? 'They post Holler deals when they have room, and new ones show up here first.' : 'When they post a Holler deal, it shows up here first.'}
          </p>
          <div className="place-fix"><span>Something out of date?</span><ReportLink place={p} /></div>
        </section>

        {here.length ? (
          <section>
            <div className="shead"><div><h2><i className="live-dot" />Live at {p.name}</h2><p>Claim on your phone, then show it at the counter.</p></div></div>
            <LiveTiles deals={here} />
          </section>
        ) : null}

        {nearbyDeals.length ? (
          <section>
            <div className="shead">
              <div><h2>{here.length ? 'More deals nearby' : `Deals near ${p.name}`}</h2><p>Live right now, closest first.</p></div>
              <Link href="/" className="linkbtn">All Smokies deals →</Link>
            </div>
            <LiveTiles deals={nearbyDeals} />
          </section>
        ) : null}

        {nearby.length ? (
          <section>
            <div className="shead"><div><h2>Close to {p.name}</h2><p>Make a day of it. Distances are as the crow flies.</p></div><Link href="/explore?view=map" className="linkbtn">See the map →</Link></div>
            <ul className="near-list">
              {nearby.map((x) => (
                <li key={x.id}>
                  <Link href={`/places/${x.slug}`}>
                    <b>{x.name}</b>
                    <small>{LABEL[x.category] || ''}{x.subcategory ? ` · ${x.subcategory}` : ''}</small>
                  </Link>
                  <span className="near-mi">{fmtMi(x.m)}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="town-more">
          {!p.business_id ? (
            <div className="town-biz">
              <b>Is this your business?</b>
              <span>{views >= 5 ? <><b>{views} visitors</b> looked at this page in the last 30 days. </> : null}Claim this listing for free. Post a deal when you’re slow and visitors nearby see it in minutes.</span>
              <Link href={`/business/signup?place=${encodeURIComponent(p.slug)}`} className="btn btn-orange btn-sm">Claim {p.name}</Link>
            </div>
          ) : (
            <div className="town-biz">
              <b>{p.name} is on Holler</b>
              <span>They post deals when they have room. Check back, or browse what’s live across the Smokies.</span>
              <Link href="/" className="btn btn-orange btn-sm">See live deals</Link>
            </div>
          )}
          <div className="place-more">
            <b>Planning the rest of the day?</b>
            <span>See every live deal in {p.town || 'the Smokies'}, or browse the map.</span>
            <div className="town-links">
              {townSlug ? <Link href={`/things-to-do/${townSlug}`} className="btn btn-ghost btn-sm">Things to do in {p.town}</Link> : null}
              <Link href="/explore?view=map" className="btn btn-ghost btn-sm">Open the map</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
      <PlaceView slug={p.slug} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ n: 'Holler', u: 'https://hollerdeals.com/' }, ...(townSlug ? [{ n: p.town, u: `https://hollerdeals.com/things-to-do/${townSlug}` }] : []), { n: p.name, u: `https://hollerdeals.com/places/${p.slug}` }].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.n, item: c.u })) }).replace(/</g, '\\u003c') }} />
    </div>
  );
}

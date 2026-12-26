// "Go-karts in Pigeon Forge": one page per type of place in each town, for the way visitors search.
// Lists every place of that type (Holler members first) and any live deals there. Refreshed every 10 minutes.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SkyScene } from '@/components/scene';
import { SiteFooter, TopNav } from '@/components/site';
import { LiveTiles } from '@/components/deals';
import { TOWN_NAMES, typeSlug } from '@/lib/towns';

export const revalidate = 600;
export const dynamicParams = true;

const SUPABASE_URL = process.env.HOLLER_REST_OVERRIDE || 'https://hkhyhnrxqtllpqasikyz.supabase.co';
const KEY = 'sb_publishable_0rhGYC6tbJUZoj3Q_npz4A_PyS5GmwL';

async function rest(path) {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, next: { revalidate: 600 } });
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}

async function placesIn(townName) {
  return rest(`directory?select=id,slug,name,town,category,subcategory,address,business_id&is_active=eq.true&town=eq.${encodeURIComponent(townName)}&order=name.asc&limit=1000`);
}

export async function generateStaticParams() {
  const rows = await rest('directory?select=town,subcategory&is_active=eq.true&limit=2000');
  const counts = {};
  rows.forEach((r) => {
    const town = Object.entries(TOWN_NAMES).find(([, n]) => n === r.town)?.[0];
    if (!town || !r.subcategory) return;
    const k = `${town}|${typeSlug(r.subcategory)}`;
    counts[k] = (counts[k] || 0) + 1;
  });
  return Object.entries(counts).filter(([, n]) => n >= 2).map(([k]) => { const [town, type] = k.split('|'); return { town, type }; });
}

async function load(town, type) {
  const townName = TOWN_NAMES[town];
  if (!townName) return null;
  const places = await placesIn(townName);
  const list = places.filter((p) => typeSlug(p.subcategory) === type);
  if (list.length < 1) return null;
  return { townName, places, list, label: list[0].subcategory };
}

export async function generateMetadata({ params }) {
  const { town, type } = await params;
  const d = await load(town, type);
  if (!d) return {};
  return {
    title: `${d.label} in ${d.townName}, TN: live deals and all ${d.list.length} places`,
    description: `Every ${d.label.toLowerCase()} spot in ${d.townName}, TN in one list, with any live Holler deals first. Claim on your phone and show it at the counter. Free, no app.`,
    alternates: { canonical: `/things-to-do/${town}/${type}` },
  };
}

export default async function TypePage({ params }) {
  const { town, type } = await params;
  const d = await load(town, type);
  if (!d) notFound();
  const { townName, places, list, label } = d;

  const ids = list.map((p) => p.business_id).filter(Boolean);
  const now = new Date().toISOString();
  const deals = ids.length
    ? await rest(`deals?select=id,title,badge,badge_sub,regular_price_cents,deal_price_cents,is_indoor,starts_at,ends_at,business_id,businesses(name,category,address,photo_path)&status=eq.live&starts_at=lte.${now}&ends_at=gt.${now}&business_id=in.(${ids.join(',')})&order=ends_at.asc&limit=50`)
    : [];
  const liveBiz = new Set(deals.map((x) => x.business_id));
  const sorted = [...list].sort((a, b) => (liveBiz.has(b.business_id) ? 2 : b.business_id ? 1 : 0) - (liveBiz.has(a.business_id) ? 2 : a.business_id ? 1 : 0));

  const siblings = {};
  places.forEach((p) => { if (p.subcategory && p.category === list[0].category) siblings[p.subcategory] = (siblings[p.subcategory] || 0) + 1; });
  const others = Object.entries(siblings).filter(([s, n]) => s !== label && n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 8);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${label} in ${townName}, TN`,
    itemListElement: sorted.slice(0, 30).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `https://hollerdeals.com/places/${p.slug}`, name: p.name })),
  };

  return (
    <div className="site">
      <header className="page-hero town-hero">
        <SkyScene height={200} />
        <TopNav />
        <div className="wrap town-hero-inner">
          <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Holler</Link><span>›</span><Link href={`/things-to-do/${town}`}>{townName}</Link><span>›</span><span>{label}</span></nav>
          <h1>{label} in {townName}</h1>
          <p>All {list.length} {list.length === 1 ? 'place' : 'places'} we list in {townName}, with any live Holler deal at the top. Prices drop when businesses have room, so check back through the day.</p>
          <div className="town-stats">
            <span><b>{deals.length}</b> {deals.length === 1 ? 'deal' : 'deals'} live now</span>
            <span><b>{list.length}</b> to choose from</span>
          </div>
        </div>
      </header>

      <main className="wrap town-main">
        {deals.length ? (
          <section>
            <div className="shead"><div><h2><i className="live-dot" />Live deals</h2><p>Claim on your phone, then show it at the counter.</p></div></div>
            <LiveTiles deals={deals} />
          </section>
        ) : null}

        <section>
          <div className="shead"><div><h2>The full list</h2><p>{deals.length ? 'Places with a live deal come first.' : 'No live deals in this group right now. New ones drop all day.'}</p></div><Link href="/explore?view=map" className="linkbtn">See the map →</Link></div>
          <ul className="near-list">
            {sorted.map((p) => (
              <li key={p.id}>
                <Link href={`/places/${p.slug}`}><b>{p.name}</b><small>{p.address || p.subcategory}</small></Link>
                {liveBiz.has(p.business_id) ? <span className="near-mi live"><i className="live-dot" />Deal</span> : p.business_id ? <em className="on-holler">On Holler</em> : null}
              </li>
            ))}
          </ul>
        </section>

        {others.length ? (
          <section>
            <div className="shead"><div><h2>More in {townName}</h2></div></div>
            <div className="type-links">
              {others.map(([s, n]) => <Link key={s} href={`/things-to-do/${town}/${typeSlug(s)}`} className="btn btn-ghost btn-sm">{s} <small>{n}</small></Link>)}
              <Link href={`/things-to-do/${town}`} className="btn btn-ghost btn-sm">Everything in {townName}</Link>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ n: 'Holler', u: 'https://hollerdeals.com/' }, { n: townName, u: `https://hollerdeals.com/things-to-do/${town}` }, { n: label, u: `https://hollerdeals.com/things-to-do/${town}/${type}` }].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.n, item: c.u })) }).replace(/</g, '\\u003c') }} />
    </div>
  );
}

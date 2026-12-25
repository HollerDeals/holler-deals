// Trip guides built from Holler's directory: every matching place, grouped by type, with live deals on top.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SkyScene } from '@/components/scene';
import { SiteFooter, TopNav } from '@/components/site';
import { LiveTiles } from '@/components/deals';
import { GUIDES } from '@/lib/guides';

export const revalidate = 600;
export const dynamicParams = false;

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

export function generateStaticParams() {
  return Object.keys(GUIDES).map((guide) => ({ guide }));
}

export async function generateMetadata({ params }) {
  const { guide } = await params;
  const g = GUIDES[guide];
  if (!g) return {};
  return {
    title: `${g.title}: places and live deals`,
    description: `${g.intro.split('. ')[0]}. Every place in one list, with live Holler deals first.`,
    alternates: { canonical: `/guides/${guide}` },
  };
}

export default async function GuidePage({ params }) {
  const { guide } = await params;
  const g = GUIDES[guide];
  if (!g) notFound();
  const now = new Date().toISOString();
  const [places, deals] = await Promise.all([
    rest('directory?select=id,slug,name,town,subcategory,business_id&is_active=eq.true&order=name.asc&limit=1000'),
    rest(`deals?select=id,title,badge,badge_sub,regular_price_cents,deal_price_cents,is_indoor,good_for,starts_at,ends_at,business_id,businesses(name,category,address,photo_path)&status=eq.live&starts_at=lte.${now}&ends_at=gt.${now}&order=ends_at.asc&limit=200`),
  ]);
  const inGuide = places.filter((p) => g.types.includes(p.subcategory));
  const ids = new Set(inGuide.map((p) => p.business_id).filter(Boolean));
  const picks = deals.filter((d) => (g.indoorDeals && d.is_indoor) || (g.mood && (d.good_for || []).includes(g.mood)) || ids.has(d.business_id)).slice(0, 8);
  const liveBiz = new Set(deals.map((d) => d.business_id));
  const others = Object.entries(GUIDES).filter(([k]) => k !== guide);

  return (
    <div className="site">
      <header className="page-hero town-hero">
        <SkyScene height={200} />
        <TopNav />
        <div className="wrap town-hero-inner">
          <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Holler</Link><span>›</span><span>Guides</span><span>›</span><span>{g.short}</span></nav>
          <h1>{g.title}</h1>
          <p>{g.intro}</p>
          <div className="town-stats">
            <span><b>{picks.length}</b> {picks.length === 1 ? 'deal' : 'deals'} live now</span>
            <span><b>{inGuide.length}</b> places in this guide</span>
          </div>
        </div>
      </header>

      <main className="wrap town-main">
        {picks.length ? (
          <section>
            <div className="shead"><div><h2><i className="live-dot" />Live deals for this</h2><p>Claim on your phone, then show it at the counter.</p></div><Link href="/" className="linkbtn">All deals →</Link></div>
            <LiveTiles deals={picks} />
          </section>
        ) : null}

        <p className="guide-tip"><b>Tip:</b> {g.tip}</p>

        {g.types.map((t) => {
          const list = inGuide.filter((p) => p.subcategory === t).sort((a, b) => (liveBiz.has(b.business_id) ? 2 : b.business_id ? 1 : 0) - (liveBiz.has(a.business_id) ? 2 : a.business_id ? 1 : 0));
          if (!list.length) return null;
          return (
            <section key={t}>
              <div className="shead"><div><h2>{t}</h2><p>{list.length} {list.length === 1 ? 'place' : 'places'} across the three towns</p></div></div>
              <ul className="near-list">
                {list.map((p) => (
                  <li key={p.id}>
                    <Link href={`/places/${p.slug}`}><b>{p.name}</b><small>{p.town}</small></Link>
                    {liveBiz.has(p.business_id) ? <span className="near-mi live"><i className="live-dot" />Deal</span> : p.business_id ? <em className="on-holler">On Holler</em> : null}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <section className="town-more">
          <div>
            <h2>More guides</h2>
            <div className="town-links">{others.map(([k, o]) => <Link key={k} href={`/guides/${k}`} className="btn btn-ghost">{o.title}</Link>)}</div>
          </div>
          <div className="town-biz">
            <b>Run one of these places?</b>
            <span>Post a deal when you’re slow and visitors planning their day see it in minutes.</span>
            <Link href="/for-business" className="btn btn-orange btn-sm">See how Holler works</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

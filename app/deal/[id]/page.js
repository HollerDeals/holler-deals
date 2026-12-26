'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const SmokiesMap = dynamic(() => import('@/components/smokies-map'), { ssr: false });
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { money, timeLeft, visitorToken, partnerSlug, endsSoon } from '@/lib/util';
import { Icon, showWas } from '@/components/ui';
import { CatIcon, catOf, clock, LiveTiles, useNow, useClaimCounts, useTrackViews, scarcityText } from '@/components/deals';
import { SiteFooter, TopNav } from '@/components/site';
import { Mascot } from '@/components/mascot';
import { photoUrl } from '@/lib/photos';
import { isFollowing, toggleFollow } from '@/lib/follows';
import { creditRefClaim, getPlan, togglePlan, shareLink } from '@/lib/growth';

export default function DealPage() {
  const { id } = useParams();
  const router = useRouter();
  const [deal, setDeal] = useState(undefined);
  const counts = useClaimCounts(id ? [id] : []);
  useTrackViews(id ? [id] : [], 'open');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [spot, setSpot] = useState(null);
  const [spots, setSpots] = useState([]); // every listing linked to this business (more than one = several locations)
  const [surprise, setSurprise] = useState(false);
  const [following, setFollowing] = useState(false);
  const [others, setOthers] = useState([]);
  const [endedBiz, setEndedBiz] = useState(null);
  const [inPlan, setInPlan] = useState(false);
  useEffect(() => { setInPlan(getPlan().includes(id)); }, [id]);
  const bizId = deal?.business_id || endedBiz?.id;
  const bizName = deal?.businesses?.name || endedBiz?.name;
  useEffect(() => { if (bizId) setFollowing(isFollowing(bizId)); }, [bizId]);
  useEffect(() => { setSurprise(new URLSearchParams(window.location.search).get('surprise') === '1'); }, [id]);
  async function spinAgain() {
    const nowIso = new Date().toISOString();
    const { data } = await supabase.from('deals').select('id').eq('status', 'live').lte('starts_at', nowIso).gt('ends_at', nowIso).neq('id', id).limit(200);
    if (data?.length) router.replace(`/deal/${data[Math.floor(Math.random() * data.length)].id}?surprise=1`);
  }
  const now = useNow(!!deal && endsSoon(deal.ends_at));

  useEffect(() => {
    supabase
      .from('deals')
      .select('*, businesses(name,category,address,phone,website,description,photo_path,gallery)')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        setDeal(data || null);
        const over = !data || data.status !== 'live' || new Date(data.ends_at) < new Date();
        if (over) {
          if (!data) {
            supabase.rpc('ended_deal_info', { p_id: id }).then(({ data: info }) => {
              const row = info?.[0];
              if (row) setEndedBiz({ id: row.business_id, name: row.business_name, category: row.category });
            });
          }
          const nowIso = new Date().toISOString();
          supabase.from('deals').select('id,title,badge,badge_sub,regular_price_cents,deal_price_cents,is_indoor,starts_at,ends_at,businesses(name,category,address,photo_path)')
            .eq('status', 'live').lte('starts_at', nowIso).gt('ends_at', nowIso).limit(40)
            .then(({ data: live }) => {
              const all = live || [];
              const same = all.filter((x) => x.businesses?.category === data?.businesses?.category);
              setOthers([...same, ...all.filter((x) => !same.includes(x))].slice(0, 4));
            });
        }
        if (data?.business_id) {
          supabase.from('directory').select('id,slug,name,category,address,town,lat,lng,business_id').eq('business_id', data.business_id).limit(10)
            .then(({ data: d }) => { setSpots(d || []); setSpot((d || []).find((x) => Number.isFinite(x.lat)) || null); });
        }
      });
  }, [id]);

  async function claim() {
    setBusy(true);
    setError('');
    const { data, error } = await supabase.rpc('claim_deal', {
      p_deal_id: id,
      p_visitor_token: visitorToken(),
      p_partner_slug: partnerSlug(),
    });
    setBusy(false);
    if (error) { setError(error.message || 'Could not claim this deal.'); return; }
    creditRefClaim();
    router.push(`/coupon/${data[0].code}?new=1`);
  }

  async function share() {
    const url = shareLink(`/deal/${id}`);
    try {
      if (navigator.share) { await navigator.share({ title: deal.title, text: `Want to do this? ${deal.title} at ${deal.businesses?.name}. Grab your own coupon here:`, url }); return; }
      await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  const upcoming = !!deal && new Date(deal.starts_at) > new Date();
  const startsLabel = deal ? new Date(deal.starts_at).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : '';
  if (deal === undefined) return <div className="site"><div className="deal-loading"><div className="sk" style={{ height: 300, borderRadius: 0 }} /></div></div>;
  if (deal === null || deal.status !== 'live' || new Date(deal.ends_at) < new Date()) {
    return (
      <div className="site">
        <div className="page-hero slim"><TopNav /></div>
        <main className="wrap ended">
          <Mascot pose="sleep" size={112} />
          <h1>This deal has ended</h1>
          <p>{bizName ? `${bizName} may post another soon. ` : 'It was popular. '}New deals drop all day, so there’s plenty more to see.</p>
          <div className="ended-acts">
            <Link href="/" className="btn btn-orange">See today’s deals</Link>
            {bizId ? (
              <button type="button" className={`follow-btn big ${following ? 'on' : ''}`} aria-pressed={following} onClick={() => setFollowing(toggleFollow(bizId, bizName || 'This place'))}>
                {following ? `♥ Following ${bizName || ''}` : `♡ Follow ${bizName || 'this place'}`}
              </button>
            ) : null}
          </div>
          {following ? <small className="ended-note">Their next deal will show first on Holler’s home page, on this phone.</small> : null}
          {others.length ? (
            <section className="ended-more">
              <h2>Live right now instead</h2>
              <LiveTiles deals={others} />
            </section>
          ) : null}
        </main>
        <SiteFooter />
      </div>
    );
  }
  const c = catOf(deal);
  const b = deal.businesses || {};
  const soon = endsSoon(deal.ends_at);
  const left = upcoming ? `Starts ${startsLabel}` : soon ? `Ends in ${clock(deal.ends_at, now)}` : timeLeft(deal.ends_at);
  const save = showWas(deal) ? deal.regular_price_cents - deal.deal_price_cents : 0;

  return (
    <div className="site deal-site">
      <div className={`deal-hero art-hero ${b.photo_path ? 'has-photo' : ''}`} style={{ '--a': c.a, '--b': c.b }}>
        {b.photo_path ? <img className="art-photo" src={photoUrl(b.photo_path)} alt={`${b.name}`} /> : null}
        <svg className="art-ridge" viewBox="0 0 400 80" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 50 C50 28 90 44 140 30 S230 16 280 36 S360 26 400 32 L400 80 L0 80Z" fill="rgba(255,255,255,.12)" />
          <path d="M0 64 C60 50 110 62 170 54 S270 48 320 60 S380 56 400 58 L400 80 L0 80Z" fill="rgba(0,0,0,.10)" />
        </svg>
        {b.photo_path ? null : <span className="art-icon dh-icon"><CatIcon name={c.icon} size={260} color="#fff" width={1.1} /></span>}
        <TopNav />
        <div className="wrap deal-hero-inner">
          <button className="back" aria-label="Back to deals" onClick={() => (history.length > 1 ? router.back() : router.push('/'))}><Icon name="back" color="#15231B" width={2.2} /></button>
          <div className="big">
            <span className={`glass dh-pill ${soon ? 'hot' : ''}`}>{soon ? <i className="live-dot" /> : <Icon name="clock" size={13} width={2.4} />}{left}</span>
            <div className="hero-num">{deal.badge}<span>{deal.badge_sub}</span></div>
          </div>
        </div>
      </div>

      <div className="wrap deal-layout">
        <main className="detail-card deal-main">
          {surprise ? (
            <div className="surprise-strip">
              <Mascot pose="wave" size={44} decorative />
              <span><b>The bear picked this one for you.</b> Not feeling it?</span>
              <button type="button" onClick={spinAgain}>Pick another</button>
            </div>
          ) : null}
          <div>
            <div className="biz-row">
              <div className="biz" style={{ fontSize: 13 }}>{b.name}</div>
              <button type="button" className={`follow-btn ${following ? 'on' : ''}`} aria-pressed={following} onClick={() => setFollowing(toggleFollow(deal.business_id, b.name))}>
                {following ? '♥ Following' : '♡ Follow'}
              </button>
            </div>
            <h1 className="deal-h1">{deal.title}</h1>
          </div>
          <div className="tags">
            <span className="tag2 cat" style={{ '--a': c.a, '--b': c.b }}><CatIcon name={c.icon} size={14} color="#fff" width={2.2} />{c.label}</span>
            {deal.is_indoor ? <span className="tag2"><CatIcon name="umbrella" size={14} width={2.2} />Indoor</span> : null}
            {(deal.good_for || []).includes('kids') ? <span className="tag2"><CatIcon name="kid" size={14} width={2.2} />Good for kids</span> : null}
            {(deal.good_for || []).includes('date') ? <span className="tag2"><CatIcon name="moon" size={14} width={2.2} />Date night</span> : null}
            {(deal.good_for || []).includes('groups') ? <span className="tag2"><CatIcon name="group" size={14} width={2.2} />Great for groups</span> : null}
            {deal.coupon_limit ? <span className={`tag2 ${scarcityText(deal, counts[deal.id])?.startsWith('Only') ? 'tag-low' : ''}`}>{scarcityText(deal, counts[deal.id]) || `Only ${deal.coupon_limit} coupons`}</span> : null}
            {deal.starts_at && Date.now() - new Date(deal.starts_at).getTime() < 3 * 3600000 ? <span className="tag2 tag-fresh"><i className="live-dot" />Just posted</span> : null}
            {save ? <span className="tag2 save2">Save {money(save)}</span> : null}
          </div>
          {b.description ? <p className="deal-desc">{b.description}</p> : null}
          <div className="box steps">
            <b>How it works</b>
            <div><span className="num">1</span>Tap Claim. Your code saves to this phone.</div>
            <div><span className="num">2</span>Show it at the counter before it expires.</div>
            <div><span className="num">3</span>Pay the deal price. No printing, no booklet.</div>
          </div>
          <div className="claim-row2 m-only">
            <button className={`btn btn-ghost btn-sm ${inPlan ? 'on-plan' : ''}`} onClick={() => setInPlan(togglePlan(deal.id))} aria-pressed={inPlan}>{inPlan ? '✓ In our plan' : '+ Add to our plan'}</button>
            <button className="btn btn-ghost btn-sm" onClick={share}>{copied ? 'Link copied' : 'Send to my group'}</button>
          </div>
          {inPlan ? <Link href="/plan" className="link-sm plan-link m-only">See our plan and send it to the group →</Link> : null}
          {(b.gallery || []).length ? (
            <div className="deal-gallery" aria-label={`Photos of ${b.name}`}>
              {b.gallery.map((p, i) => <img key={p} src={photoUrl(p)} alt={`${b.name}, photo ${i + 1}`} loading="lazy" decoding="async" />)}
            </div>
          ) : null}
          {deal.fine_print ? <div className="fine"><b>Fine print</b>{deal.fine_print}</div> : null}
          {b.address ? (
            <a className="box place-link" href={`https://maps.google.com/?q=${encodeURIComponent(`${b.name}, ${b.address}`)}`} target="_blank" rel="noreferrer">
              <span className="pin"><Icon name="pin" size={20} color="#6D28D9" /></span>
              <span style={{ flex: 1 }}><b style={{ fontSize: 15 }}>{b.name}</b><small>{b.address}</small></span>
              <span className="link-sm">Directions</span>
            </a>
          ) : null}
          {spots.length > 1 ? (
            <div className="deal-locs">
              <b>{spots.length} locations, the coupon works at any of them</b>
              <ul>
                {spots.map((x) => (
                  <li key={x.id}>
                    <span><b>{x.name}</b><small>{x.address || x.town}</small></span>
                    <a className="link-sm" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(x.address ? `${x.address}, ${x.town || ''} TN` : x.name)}`} target="_blank" rel="noopener noreferrer">Directions</a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {spot && Number.isFinite(spot.lat) && Number.isFinite(spot.lng) ? (
            <div className="deal-map">
              <SmokiesMap compact height={200} places={spots.filter((x) => Number.isFinite(x.lat)).length ? spots.filter((x) => Number.isFinite(x.lat)) : [spot]} deals={{ [spot.business_id]: { title: deal.title, badge: deal.badge, badge_sub: deal.badge_sub } }} />
              <Link href="/explore?view=map" className="link-sm">See everything nearby on the map</Link>
            </div>
          ) : null}
        </main>

        <aside className="claim-panel">
          <div className="claim-card">
            <div className="claim-biz">{b.name}</div>
            <div className="claim-title">{deal.title}</div>
            {deal.deal_price_cents !== null ? (
              <div className="claim-price">
                <span className="now">{money(deal.deal_price_cents)}</span>
                {showWas(deal) ? <span className="was">{money(deal.regular_price_cents)}</span> : null}
                {showWas(deal) ? <span className="save">Save {money(deal.regular_price_cents - deal.deal_price_cents)}</span> : null}
              </div>
            ) : <div className="claim-price"><span className="now">{deal.badge} {deal.badge_sub?.toLowerCase()}</span></div>}
            <div className={`claim-time ${soon ? 'urgent' : ''}`}>{soon ? <i className="live-dot" /> : <Icon name="clock" size={14} width={2.4} />}<span className="tnum">{left}</span></div>
            {error ? <div className="error">{error}</div> : null}
            {upcoming ? <div className="claim-soon"><Icon name="clock" size={16} width={2.4} />Starts {startsLabel}. Come back then to claim it.</div> : <button className="btn btn-hot claim-btn" onClick={claim} disabled={busy}>{busy ? 'Claiming…' : 'Claim this deal'}</button>}
            <div className="claim-row2">
              <button className={`btn btn-ghost btn-sm ${inPlan ? 'on-plan' : ''}`} onClick={() => setInPlan(togglePlan(deal.id))} aria-pressed={inPlan}>{inPlan ? '✓ In our plan' : '+ Add to our plan'}</button>
              <button className="btn btn-ghost btn-sm" onClick={share}>{copied ? 'Link copied' : 'Send to my group'}</button>
            </div>
            {inPlan ? <Link href="/plan" className="link-sm plan-link">See our plan and send it to the group →</Link> : null}
            <p className="claim-note">Free to claim · No account needed</p>
          </div>
        </aside>
      </div>

      <div className="bottom-bar deal-bottom">
        {deal.deal_price_cents !== null ? (
          <div>
            <div className="now" style={{ fontSize: 26 }}>{money(deal.deal_price_cents)}</div>
            {save ? <div className="bb-save">Save {money(save)}</div> : null}
          </div>
        ) : null}
        <button className="btn btn-hot" style={{ flex: 1 }} onClick={claim} disabled={busy || upcoming}>
          {upcoming ? `Starts ${startsLabel}` : busy ? 'Claiming…' : 'Claim this deal'}
        </button>
      </div>
      <div className="deal-footer"><SiteFooter /></div>
    </div>
  );
}

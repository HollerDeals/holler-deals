'use client';
// Holler's map of the Smokies: MapLibre with free OpenFreeMap tiles (no key).
// Every place is a pin coloured by category; places with live deals get a glowing deal flag.
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CAT, CatIcon } from '@/components/deals';

const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const SMOKIES = [[-83.62, 35.66], [-83.47, 35.92]]; // Gatlinburg to Sevierville

function pinEl(p, deal, onPick) {
  const c = CAT[p.category] || CAT.Attraction;
  const el = document.createElement('button');
  el.type = 'button';
  el.className = deal ? 'mpin mpin-deal' : 'mpin';
  el.style.setProperty('--a', c.a);
  el.style.setProperty('--b', c.b);
  el.setAttribute('aria-label', deal ? `${p.name}: ${deal.title}` : p.name);
  const root = createRoot(el);
  root.render(deal ? (
    <>
      <span className="mpin-ring" aria-hidden="true" />
      <span className="mpin-flag"><b>{deal.badge}</b>{deal.badge_sub ? <small>{deal.badge_sub}</small> : null}</span>
    </>
  ) : <CatIcon name={c.icon} size={13} color="#fff" width={2.4} />);
  el.addEventListener('click', (e) => { e.stopPropagation(); onPick(p); });
  return { el, root };
}

export default function SmokiesMap({ places, deals = {}, selected, onSelect, height = 560, compact = false, fit = true }) {
  const box = useRef(null);
  const map = useRef(null);
  const lib = useRef(null);
  const pins = useRef([]);
  const pick = useRef(onSelect);
  pick.current = onSelect;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let gone = false;
    import('maplibre-gl').then((m) => {
      if (gone || !box.current) return;
      const maplibregl = m.default || m;
      lib.current = maplibregl;
      const mp = new maplibregl.Map({
        container: box.current,
        style: STYLE,
        bounds: SMOKIES,
        fitBoundsOptions: { padding: 30 },
        attributionControl: { compact: true },
        cooperativeGestures: compact,
        dragRotate: false,
        pitchWithRotate: false,
      });
      mp.touchZoomRotate.disableRotation();
      if (!compact) mp.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      mp.on('load', () => setReady(true));
      mp.on('error', (e) => { if (!mp.loaded() && e?.error?.status) setFailed(true); });
      mp.on('click', () => pick.current?.(null));
      map.current = mp;
    }).catch(() => setFailed(true));
    return () => { gone = true; pins.current.forEach(({ marker, root }) => { marker.remove(); setTimeout(() => root.unmount()); }); pins.current = []; map.current?.remove(); map.current = null; };
  }, [compact]);

  useEffect(() => {
    const mp = map.current, maplibregl = lib.current;
    if (!ready || !mp || !maplibregl) return;
    pins.current.forEach(({ marker, root }) => { marker.remove(); setTimeout(() => root.unmount()); });
    pins.current = [];
    const pts = places.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
    // deal pins last so they sit on top
    pts.sort((a, b) => (deals[a.business_id] ? 1 : 0) - (deals[b.business_id] ? 1 : 0));
    for (const p of pts) {
      const deal = p.business_id ? deals[p.business_id] : null;
      const { el, root } = pinEl(p, deal, (x) => pick.current?.(x));
      el.dataset.id = p.id;
      const marker = new maplibregl.Marker({ element: el, anchor: deal ? 'bottom' : 'center' }).setLngLat([p.lng, p.lat]).addTo(mp);
      pins.current.push({ marker, root, el, id: p.id });
    }
    if (fit && pts.length) {
      if (pts.length === 1) mp.easeTo({ center: [pts[0].lng, pts[0].lat], zoom: 14.5, duration: 0 });
      else {
        const b = new maplibregl.LngLatBounds();
        pts.forEach((p) => b.extend([p.lng, p.lat]));
        mp.fitBounds(b, { padding: compact ? 40 : { top: 60, bottom: 60, left: 40, right: 40 }, maxZoom: 14.5, duration: 600 });
      }
    }
  }, [ready, places, deals, fit, compact]);

  useEffect(() => {
    pins.current.forEach(({ el, id }) => el.classList.toggle('on', selected?.id === id));
    if (selected && map.current && Number.isFinite(selected.lat)) {
      map.current.easeTo({ center: [selected.lng, selected.lat], zoom: Math.max(map.current.getZoom(), 13.5), offset: [0, compact ? 0 : 80], duration: 500 });
    }
  }, [selected, compact]);

  return (
    <div className={`smap ${compact ? 'smap-compact' : ''}`} style={{ height }}>
      <div ref={box} className="smap-canvas" />
      {!ready && !failed ? <div className="smap-wait"><i className="live-dot" />Loading the map…</div> : null}
      {failed ? <div className="smap-wait">The map couldn’t load right now. The list still has every place.</div> : null}
    </div>
  );
}

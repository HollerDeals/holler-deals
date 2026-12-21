'use client';
import { Mascot } from './mascot';
import { useEffect, useRef } from 'react';

// An original Holler mascot: a friendly black bear in an orange bandana.
export function Bear({ size = 96, wave = false, style }) {
  return (
    <svg className={`bear ${wave ? 'bear-wave' : ''}`} width={size} height={size * 0.92} viewBox="0 0 120 110" style={style} aria-hidden="true">
      <ellipse cx="60" cy="92" rx="36" ry="22" fill="#2A211C" />
      <circle cx="33" cy="24" r="12" fill="#2A211C" />
      <circle cx="33" cy="24" r="6" fill="#6B5240" />
      <circle cx="87" cy="24" r="12" fill="#2A211C" />
      <circle cx="87" cy="24" r="6" fill="#6B5240" />
      <ellipse cx="60" cy="50" rx="33" ry="30" fill="#2A211C" />
      <path d="M30 70 Q60 86 90 70 L92 78 Q60 96 28 78 Z" fill="#C2410C" />
      <path d="M56 80 L64 80 L66 92 L54 92 Z" fill="#A8370A" />
      <circle cx="36" cy="70" r="1.6" fill="#F6E7CF" /><circle cx="48" cy="76" r="1.6" fill="#F6E7CF" /><circle cx="72" cy="76" r="1.6" fill="#F6E7CF" /><circle cx="84" cy="70" r="1.6" fill="#F6E7CF" />
      <ellipse cx="60" cy="60" rx="16" ry="12" fill="#C9A27A" />
      <ellipse cx="60" cy="54.5" rx="6.5" ry="4.6" fill="#15100D" />
      <ellipse cx="58.5" cy="53.2" rx="2" ry="1.1" fill="#fff" opacity=".5" />
      <path d="M60 59 V63 M54 64 Q60 69 66 64" stroke="#15100D" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="47" cy="44" r="4.4" fill="#F6E7CF" /><circle cx="47.8" cy="44.6" r="2.8" fill="#15100D" /><circle cx="48.6" cy="43.6" r=".9" fill="#fff" />
      <circle cx="73" cy="44" r="4.4" fill="#F6E7CF" /><circle cx="73.8" cy="44.6" r="2.8" fill="#15100D" /><circle cx="74.6" cy="43.6" r=".9" fill="#fff" />
      <circle cx="40" cy="58" r="4" fill="#E58A6B" opacity=".45" /><circle cx="80" cy="58" r="4" fill="#E58A6B" opacity=".45" />
      <g className="bear-paw">
        <ellipse cx="98" cy="74" rx="9" ry="11" fill="#2A211C" />
        <ellipse cx="98" cy="77" rx="4.5" ry="5" fill="#6B5240" />
      </g>
      <ellipse cx="24" cy="86" rx="9" ry="10" fill="#2A211C" />
    </svg>
  );
}

const R = {
  r0: 'M0 78 Q24 58 44 64 T86 40 Q100 32 112 44 T150 52 Q176 30 198 22 Q214 30 230 46 T270 50 Q300 26 322 20 Q340 30 356 44 T400 48 L400 200 L0 200Z',
  r1: 'M0 92 C30 70 60 78 90 62 S150 44 190 66 S260 52 300 70 S360 50 400 62 L400 200 L0 200Z',
  r2: 'M0 118 C40 96 80 108 120 92 S200 84 240 102 S310 86 350 104 S385 96 400 100 L400 200 L0 200Z',
  r3: 'M0 140 C50 122 90 134 140 120 S220 116 270 132 S340 118 400 128 L400 200 L0 200Z',
  r4: 'M0 166 C60 150 110 160 160 152 S250 148 300 160 S370 150 400 156 L400 200 L0 200Z',
};

// A row of pines along the front ridge, built once with a fixed seed so it never changes between renders.
const TREES = (() => {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const base = (x) => 168 - 7 * Math.sin(x / 38) - 4 * Math.sin(x / 13 + 1);
  let d = 'M-4 200 L-4 ' + base(-4).toFixed(1);
  for (let x = -4; x < 406;) {
    const w = 4.4 + rnd() * 3.8;
    const h = 7 + rnd() * 12 + (rnd() > 0.86 ? 7 : 0);
    const y = base(x + w / 2);
    d += ` L${x.toFixed(1)} ${y.toFixed(1)} L${(x + w / 2).toFixed(1)} ${(y - h).toFixed(1)} L${(x + w).toFixed(1)} ${y.toFixed(1)}`;
    x += w * (0.55 + rnd() * 0.35);
  }
  return d + ' L406 200 Z';
})();

const FLIES = [[8, 72, 0], [17, 84, 2.1], [26, 66, 4.3], [34, 90, 1.2], [43, 78, 3.4], [52, 70, 5.1], [61, 88, 0.7], [70, 74, 2.8], [78, 64, 4.9], [86, 86, 1.8], [93, 72, 3.9], [12, 92, 5.6]];
const CLOUD = 'M14 40 C4 40 0 32 4 26 C8 20 16 20 18 22 C20 12 30 6 40 10 C46 2 62 2 68 12 C78 8 90 14 88 24 C96 24 100 32 96 38 C94 41 90 42 86 42 Z';

function Layer({ d, fill, k, height, children }) {
  return (
    <svg className={`ridgeset layer ${k}`} viewBox="0 0 400 200" preserveAspectRatio="none" style={{ height }}>
      <path d={d} fill={fill} />
      {children}
    </svg>
  );
}

// The themed mountain sky behind headers. Morning brings a sunrise, birds and clouds; the afternoon a golden sun;
// the night a moon, stars, fireflies and the odd shooting star. Layers drift as the page scrolls or the mouse moves.
export function SkyScene({ bear = false, height = 200 }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0; let mx = 0; let sy = 0;
    const paint = () => { raf = 0; el.style.setProperty('--mx', mx.toFixed(3)); el.style.setProperty('--sy', Math.min(sy, 700).toFixed(0)); };
    const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
    // Scroll parallax only for a scene at the top of the page (the hero); scenes further down
    // (banners) would otherwise slide their mountains out of view.
    const atTop = el.getBoundingClientRect().top + window.scrollY < 120;
    const onScroll = () => { if (atTop) { sy = window.scrollY; ask(); } };
    const onMove = (e) => { mx = (e.clientX / window.innerWidth) * 2 - 1; ask(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('pointermove', onMove); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return (
    <div className="sky" aria-hidden="true" ref={ref}>
      <div className="sky-glow" />
      <div className="stars" />
      <div className="stars stars-b" />
      <i className="shooting" />
      <i className="shooting s2" />
      <div className="orb"><i className="rays" /></div>
      <div className="clouds">
        {[0, 1, 2, 3].map((n) => <svg key={n} className={`cloud c${n}`} viewBox="0 0 100 44"><path d={CLOUD} /></svg>)}
      </div>
      <div className="birds">
        {[0, 1, 2].map((n) => (
          <svg key={n} className={`bird b${n}`} viewBox="0 0 24 10"><path d="M1 6 Q6 0 12 6 Q18 0 23 6" /></svg>
        ))}
      </div>
      <Layer d={R.r0} fill="var(--r0)" k="l0" height={height} />
      <Layer d={R.r1} fill="var(--r1)" k="l1" height={height} />
      <Layer d={R.r2} fill="var(--r2)" k="l2" height={height} />
      <div className="fog fog1" />
      <Layer d={R.r3} fill="var(--r3)" k="l3" height={height} />
      {bear ? <div className="peek"><Mascot pose="wave" size={96} decorative eager className="bear" /></div> : null}
      <Layer d={R.r4} fill="var(--r4)" k="l4" height={height}><path d={TREES} fill="var(--r4)" /></Layer>
      <div className="flies">{FLIES.map(([x, y, t], n) => <i key={n} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `-${t}s, -${t * 1.7}s` }} />)}</div>
      <div className="fog fog2" />
    </div>
  );
}

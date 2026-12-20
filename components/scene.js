'use client';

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
  r1: 'M0 92 C30 70 60 78 90 62 S150 44 190 66 S260 52 300 70 S360 50 400 62 L400 200 L0 200Z',
  r2: 'M0 118 C40 96 80 108 120 92 S200 84 240 102 S310 86 350 104 S385 96 400 100 L400 200 L0 200Z',
  r3: 'M0 140 C50 122 90 134 140 120 S220 116 270 132 S340 118 400 128 L400 200 L0 200Z',
  r4: 'M0 166 C60 150 110 160 160 152 S250 148 300 160 S370 150 400 156 L400 200 L0 200Z',
};

// The themed mountain sky behind headers: gradient sky, sun or moon, stars, ridges, fog and an optional bear.
export function SkyScene({ bear = false, height = 200 }) {
  return (
    <div className="sky" aria-hidden="true">
      <div className="stars" />
      <div className="orb" />
      <svg className="ridgeset" viewBox="0 0 400 200" preserveAspectRatio="none" style={{ height }}>
        <path d={R.r1} fill="var(--r1)" />
        <path d={R.r2} fill="var(--r2)" />
        <path d={R.r3} fill="var(--r3)" />
      </svg>
      <div className="fog fog1" />
      {bear ? <div className="peek"><Bear size={58} /></div> : null}
      <svg className="ridgeset" viewBox="0 0 400 200" preserveAspectRatio="none" style={{ height }}>
        <path d={R.r4} fill="var(--r4)" />
      </svg>
      <div className="fog fog2" />
    </div>
  );
}

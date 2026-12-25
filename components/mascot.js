// Holler's mascot: the bandana bear. Poses live in /public/bear as webp.
const DIM = {
  wave: [549, 720], phone: [554, 720], cheer: [630, 720], sneak: [568, 720],
  sleep: [720, 432], pancakes: [442, 720], coaster: [689, 720], kart: [720, 587],
};
const ALT = {
  wave: 'Holler bear waving', phone: 'Holler bear holding a phone', cheer: 'Holler bear cheering',
  sneak: 'Holler bear sneaking off with a coupon', sleep: 'Holler bear asleep', pancakes: 'Holler bear in a stack of pancakes',
  coaster: 'Holler bear on a mountain coaster', kart: 'Holler bear driving a go-kart',
};

export function Mascot({ pose = 'wave', size = 120, alt, decorative = false, className = '', style, eager = false }) {
  const [w, h] = DIM[pose] || DIM.wave;
  const height = size;
  const width = Math.round((w / h) * size);
  return (
    <img
      src={size <= 160 ? `/bear/bear-${pose}-sm.webp` : `/bear/bear-${pose}.webp`}
      srcSet={size <= 160 ? `/bear/bear-${pose}-sm.webp 1x, /bear/bear-${pose}.webp 3x` : undefined}
      width={width}
      height={height}
      alt={decorative ? '' : alt || ALT[pose]}
      aria-hidden={decorative ? 'true' : undefined}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      className={`mascot mascot-${pose} ${className}`.trim()}
      style={style}
    />
  );
}

// A little trail of bear paw prints wandering across the page.
const PAW = 'M0 6.2c-2.6 0-5 2.3-5 4.6 0 1.9 1.7 2.7 3 2.2 1-.4 1.4-.4 2 0 .6.4 1 .4 2 0 1.3-.5 3-1.3 3-3.2 0-2.3-2.4-4.6-5-4.6Zm-5.4-.6c1.1-.2 1.7-1.5 1.4-2.9-.3-1.4-1.4-2.3-2.5-2.1-1.1.2-1.7 1.5-1.4 2.9.3 1.4 1.4 2.3 2.5 2.1Zm10.8 0c1.1.2 2.2-.7 2.5-2.1.3-1.4-.3-2.7-1.4-2.9-1.1-.2-2.2.7-2.5 2.1-.3 1.4.3 2.7 1.4 2.9ZM-2.3 3.3c1.2 0 2-1.3 2-2.9S-1.1-2.5-2.3-2.5s-2 1.3-2 2.9.8 2.9 2 2.9Zm4.6 0c1.2 0 2-1.3 2-2.9S3.5-2.5 2.3-2.5s-2 1.3-2 2.9.8 2.9 2 2.9Z';
export function PawTrail({ className = '' }) {
  const steps = Array.from({ length: 12 }, (_, i) => {
    const x = 60 + i * 76;
    const mid = 40 + Math.sin(i * 0.45) * 10;
    const y = mid + (i % 2 ? 13 : -13);
    const r = 90 + Math.cos(i * 0.45) * 10 + (i % 2 ? 6 : -6);
    return <path key={i} d={PAW} transform={`translate(${x} ${y}) rotate(${r}) scale(2.1)`} style={{ animationDelay: `${i * 0.12}s` }} />;
  });
  return (
    <svg className={`pawtrail ${className}`} viewBox="0 0 960 80" preserveAspectRatio="xMidYMid meet" aria-hidden="true">{steps}</svg>
  );
}

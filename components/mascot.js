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
      src={`/bear/bear-${pose}.webp`}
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

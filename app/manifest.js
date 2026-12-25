// Lets visitors add Holler to their home screen, so coupons and new deals are one tap away during their trip.
export default function manifest() {
  return {
    name: 'Holler Deals',
    short_name: 'Holler',
    description: 'Live deals in Pigeon Forge, Gatlinburg and Sevierville. Claim on your phone, show it at the counter.',
    start_url: '/?utm_source=homescreen',
    scope: '/',
    display: 'standalone',
    background_color: '#2A1E4A',
    theme_color: '#2A1E4A',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

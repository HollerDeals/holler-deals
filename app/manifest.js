export default function manifest() {
  return {
    name: 'Holler Deals',
    short_name: 'Holler',
    description: 'Live deals in the Great Smoky Mountains',
    start_url: '/',
    display: 'standalone',
    background_color: '#F5F4EF',
    theme_color: '#2B3650',
    icons: [{ src: '/icon.png', sizes: '512x512', type: 'image/png' }, { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  };
}

export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/business', '/coupon', '/saved', '/welcome'] }],
    sitemap: 'https://hollerdeals.com/sitemap.xml',
  };
}

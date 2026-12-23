export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/business', '/coupon', '/staff', '/saved', '/welcome'] }],
    sitemap: 'https://hollerdeals.com/sitemap.xml',
  };
}

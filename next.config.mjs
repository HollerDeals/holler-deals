/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fonts and the bear used to draw link preview images on the server.
  outputFileTracingIncludes: { '/**/opengraph-image': ['./assets/og/**'] },
  // The owner one-pager is a static page so it prints cleanly: hollerdeals.com/overview
  async rewrites() {
    return [{ source: '/overview', destination: '/overview.html' }];
  },
};
export default nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The owner one-pager is a static page so it prints cleanly: hollerdeals.com/overview
  async rewrites() {
    return [{ source: '/overview', destination: '/overview.html' }];
  },
};
export default nextConfig;

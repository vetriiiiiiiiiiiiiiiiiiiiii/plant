/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  async headers() {
    return [
      { source: '/:kind(media|fonts)/v:n/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/media/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }] },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ];
  },
  /** Addresses from earlier versions of the site. */
  async redirects() {
    return [
      { source: '/:lang(en|ar|ur)/tabletop', destination: '/:lang/c03', permanent: true },
      { source: '/:lang(en|ar|ur)/gardens', destination: '/:lang/compare', permanent: true },
      { source: '/:lang(en|ar|ur)/gardens/:size', destination: '/:lang/c08', permanent: true },
      { source: '/:lang(en|ar|ur)/supplies/cartridges', destination: '/:lang/supplies/spares', permanent: true },
      { source: '/:lang(en|ar|ur)/support/tabletop', destination: '/:lang/support/c03', permanent: true },
      { source: '/:lang(en|ar|ur)/support/gardens', destination: '/:lang/support/c08', permanent: true },
      { source: '/:lang(en|ar|ur)/growing', destination: '/:lang/c08', permanent: true },
      { source: '/:lang(en|ar|ur)/robotics', destination: '/:lang/farms', permanent: true },
      { source: '/:lang(en|ar|ur)/applications', destination: '/:lang/farms', permanent: true },
    ];
  },
};
export default nextConfig;

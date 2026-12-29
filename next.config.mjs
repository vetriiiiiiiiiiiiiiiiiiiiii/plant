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
  /** Addresses from the first version of the site. */
  async redirects() {
    return [
      { source: '/:lang(en|ar|ur)/growing', destination: '/:lang/gardens', permanent: true },
      { source: '/:lang(en|ar|ur)/robotics', destination: '/:lang/farms', permanent: true },
      { source: '/:lang(en|ar|ur)/applications', destination: '/:lang/farms', permanent: true },
    ];
  },
};
export default nextConfig;

import type { NextConfig } from 'next';

// Server configuration only. Requests cannot select the upstream destination.
const apiOrigin = process.env['API_UPSTREAM_ORIGIN'] ?? 'http://127.0.0.1:3001';
if (
  !URL.canParse(apiOrigin) ||
  new URL(apiOrigin).origin !== apiOrigin ||
  !['http:', 'https:'].includes(new URL(apiOrigin).protocol)
) {
  throw new Error('Invalid API_UPSTREAM_ORIGIN');
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: ['@lucy-spa/ui'],
  // The Excel import applies a big file in one request (about 23 s for 2,000 rows here; its transaction may take up to 120 s).
  // Next's own rewrite proxy gives up after 30 s unless told otherwise.
  experimental: { proxyTimeout: 150_000 },
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiOrigin}/api/:path*` }];
  },
  async redirects() {
    return [
      { source: '/', destination: '/vi', permanent: false },
      // The booking page left the member area (Owner, 2026-11-02): it is `/{locale}/booking`. The old address answers at once with a redirect (the query and the language are kept by the
      // router), so a saved link, a bookmark or the API's own booking link (chat) never passes through the account shell or its "checking" frame, and the redirect adds no history entry.
      { source: '/:locale(vi|en)/account/book', destination: '/:locale/booking', permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
      {
        // The admin's season preview draws this one page in a frame of its own origin (S6b); every other page stays
        // unframeable. The page itself answers 404 unless the session holds MANAGE_WEBSITE_CONTENT.
        source: '/:locale/season-preview',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'private, no-store' },
        ],
      },
    ];
  },
};

export default nextConfig;

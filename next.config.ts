import type { NextConfig } from 'next';

const config: NextConfig = {
  agentRules: false,
  devIndicators: false,
  // Pin one origin at build time for static and on-demand metadata alike.
  env: { PREVIEW_ORIGIN: process.env.PREVIEW_ORIGIN ?? 'http://127.0.0.1:3000' },
  // Keep canonical and robots metadata in the initial HTML head.
  htmlLimitedBots: /.*/,
  poweredByHeader: false,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
      ],
    }];
  },
};

export default config;

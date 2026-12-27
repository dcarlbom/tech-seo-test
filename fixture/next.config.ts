import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      {
        source: '/:locale/gear/:slug',
        destination: '/:locale/products/:slug',
        permanent: false,
      },
      {
        source: '/blog/:slug',
        destination: '/en-us/guides/:slug',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;

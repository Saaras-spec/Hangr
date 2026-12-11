import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@hangr/shared'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

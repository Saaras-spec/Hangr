import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  allowedDevOrigins: ['127.0.0.1'],
  transpilePackages: ['@hangr/shared'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

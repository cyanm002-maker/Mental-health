import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@campuscare/shared-contracts'],
};

export default nextConfig;

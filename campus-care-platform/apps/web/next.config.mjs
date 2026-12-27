import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@campuscare/shared-contracts'],
  images: {
    unoptimized: true,
  },
  ...(process.env.VERCEL
    ? {}
    : { outputFileTracingRoot: path.join(__dirname, '../..') }),
};

export default nextConfig;

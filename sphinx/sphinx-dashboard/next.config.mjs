/** @type {import('next').NextConfig} */
const isExport = process.env.NEXT_EXPORT === 'true';

import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  outputFileTracingRoot: __dirname,
  experimental: {
    webpackMemoryOptimizations: true,
  },
  transpilePackages: ['react-map-gl', 'maplibre-gl'],
  ...(isExport ? {
    output: 'export',
    basePath: '/sphinx',
    trailingSlash: true,
    images: { unoptimized: true }
  } : {
    async rewrites() {
      return [
        { source: '/embed/sphinx', destination: '/embed' },
        { source: '/embed/sphinx/:path*', destination: '/embed' },
        { source: '/sphinx/:path*', destination: '/:path*' },
        { source: '/api/:path*', destination: 'http://127.0.0.1:3117/api/:path*' }
      ];
    }
  })
};

export default nextConfig;

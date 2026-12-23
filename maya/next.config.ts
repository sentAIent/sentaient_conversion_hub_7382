import type {NextConfig} from 'next';
const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
});

const isStandaloneServer = process.env.NEXT_OUTPUT_MODE === 'standalone';
const configuredBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '/maya';

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    webpackMemoryOptimizations: true,
  },
  ...(configuredBasePath ? { basePath: configuredBasePath } : {}),
  output: isStandaloneServer ? 'standalone' : 'export',
  reactStrictMode: false,
  transpilePackages: ["three", "@react-three/fiber", "@react-three/drei"],
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

import { withSentryConfig } from '@sentry/nextjs';

const isProd = process.env.NODE_ENV === 'production';

export default isProd
  ? withSentryConfig(withPWA(nextConfig), {
      silent: true,
      org: "maya",
      project: "maya-studio",
      widenClientFileUpload: true,
      disableLogger: true,
    })
  : withPWA(nextConfig);

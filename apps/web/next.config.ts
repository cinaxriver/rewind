import { loadEnvConfig } from '@next/env';
import type { NextConfig } from 'next';

loadEnvConfig(`${import.meta.dirname}/../..`, undefined, undefined, true);

const config: NextConfig = {
  transpilePackages: ['@rewind/env', '@rewind/ui'],
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'] },
    },
  },
  rewrites: async () => [
    {
      source: '/api/:path*',
      destination: `${process.env.API_URL ?? 'http://localhost:3001'}/api/:path*`,
    },
  ],
};

export default config;

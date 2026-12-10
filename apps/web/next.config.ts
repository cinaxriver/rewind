import { loadEnvConfig } from '@next/env';
import type { NextConfig } from 'next';

loadEnvConfig(`${import.meta.dirname}/../..`, undefined, undefined, true);

const config: NextConfig = {
  transpilePackages: ['@rewind/env', '@rewind/ui'],
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'] },
    },
  },
};

export default config;

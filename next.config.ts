import type { NextConfig } from 'next';

/**
 * Static export for GitHub Pages. A project site is served from /<repo-name>/,
 * so the deploy workflow passes the repo name in NEXT_PUBLIC_BASE_PATH.
 * Leave it unset for local development and for user/organisation sites.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const config: NextConfig = {
  output: 'export',
  basePath,
  assetPrefix: basePath || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default config;

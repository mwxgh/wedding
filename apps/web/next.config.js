/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // @repo/ui and @repo/types ship TypeScript source
  transpilePackages: ['@repo/ui', '@repo/types'],
  // fonts the per-guest preview image reads from disk at request time
  outputFileTracingIncludes: {
    '/i/[code]/opengraph-image': ['./assets/fonts/*'],
  },
};

export default nextConfig;

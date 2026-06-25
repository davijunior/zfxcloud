/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  transpilePackages: ['@zfxcloud/ui', '@zfxcloud/types'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.zfxsoftware.cloud' },
    ],
  },
}

module.exports = nextConfig

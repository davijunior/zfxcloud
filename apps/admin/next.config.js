/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  transpilePackages: ['@zfxcloud/ui', '@zfxcloud/types'],
}

module.exports = nextConfig

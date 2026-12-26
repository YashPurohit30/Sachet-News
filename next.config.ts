import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // Browser-side page cache: static pages (home, categories) stay at most 30 s (the lowest Next allows) instead of the
  // default 5 minutes, so after an edit or a Display Order change the home page is not shown stale (Raghav 2026-12-26).
  experimental: { staleTimes: { static: 30 } },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com' }],
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  // SEO + security headers. Before launch (ALLOW_INDEXING != "true") EVERY response says noindex,
  // including XML/RSS/images that have no <meta> tag – so a staging copy can be crawled by SEO tools but never indexed.
  async headers() {
    const indexing = process.env.ALLOW_INDEXING === 'true'
    const security = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ...(process.env.NODE_ENV === 'production' && (process.env.NEXT_PUBLIC_SITE_URL ?? '').startsWith('https://')
        ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
        : []),
    ]
    return [
      { source: '/:path*', headers: [...security, ...(indexing ? [] : [{ key: 'X-Robots-Tag', value: 'noindex' }])] },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })

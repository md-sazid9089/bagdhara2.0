import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ...(process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https://') ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }] : []),
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/assets/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
    ]
  },
}

const config = withPayload(nextConfig, { devBundleServerPackages: false })
const headersWithPayload = config.headers!
// Payload asks every new browser to load the page twice to learn its colour scheme. Only the dashboard uses that.
config.headers = async () =>
  (await headersWithPayload()).map((rule) =>
    rule.headers.some((header) => header.key === 'Critical-CH')
      ? { source: '/admin/:path*', headers: [...rule.headers, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }
      : rule,
  )

export default config

import { NextResponse, type NextRequest } from 'next/server'

import { adminPolicy, publicPolicy, uploadAddresses } from '@/lib/csp'
import { siteUrl } from '@/lib/site-url'

/** Gives every page its own Content Security Policy. Next.js reads the nonce from the request header. */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64')
  const isAdmin = /^\/admin(\/|$)/.test(request.nextUrl.pathname)
  const options = {
    nonce,
    https: siteUrl().startsWith('https://'),
    development: process.env.NODE_ENV === 'development',
  }
  const policy = isAdmin
    ? adminPolicy({ ...options, uploads: uploadAddresses(process.env.R2_ENDPOINT, process.env.R2_BUCKET) })
    : publicPolicy(options)

  const headers = new Headers(request.headers)
  headers.set('x-nonce', nonce)
  headers.set('Content-Security-Policy', policy)
  const response = NextResponse.next({ request: { headers } })
  response.headers.set('Content-Security-Policy', policy)
  return response
}

// Files and API answers get a fixed policy in next.config.ts.
export const config = { matcher: '/((?!api/|assets/|_next/).*)' }

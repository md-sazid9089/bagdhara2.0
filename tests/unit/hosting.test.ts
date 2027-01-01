import { existsSync, readdirSync } from 'node:fs'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { bundledMedia } from '@/lib/bundled-media'
import { ownOrigins, siteUrl } from '@/lib/site-url'

describe('site address', () => {
  const preview = { VERCEL_ENV: 'preview', VERCEL_BRANCH_URL: 'site-git-x.vercel.app', VERCEL_URL: 'site-abc.vercel.app', VERCEL_PROJECT_PRODUCTION_URL: 'site.vercel.app' }
  it('prefers the setting', () => expect(siteUrl({ ...preview, NEXT_PUBLIC_SITE_URL: 'https://a.example/' })).toBe('https://a.example'))
  it('follows the branch on a preview', () => {
    expect(siteUrl(preview)).toBe('https://site-git-x.vercel.app')
    expect(ownOrigins(preview)).toEqual(['https://site-git-x.vercel.app', 'https://site-abc.vercel.app'])
  })
  it('uses the local address without a host', () => expect(ownOrigins({})).toEqual(['http://localhost:3000']))
})

describe('pictures that are part of the code', () => {
  it('finds originals and smaller copies', () => {
    expect(bundledMedia('crest-3f9a1c07b2.webp')).toBe('/assets/brand/crest.webp')
    expect(bundledMedia('band-studio-3f9a1c07b2-720x539.webp')).toBe('/assets/sizes/band-studio-720x539.webp')
    for (const file of readdirSync('public/assets/sizes')) {
      expect(existsSync(`public${bundledMedia(file.replace(/(-\d+x\d+\.webp)$/, '-0123456789$1'))}`)).toBe(true)
    }
  })
  it.each(['crest.webp', 'poster-3f9a1c07b2.webp', 'constructor-3f9a1c07b2.webp', '../crest-3f9a1c07b2.png'])('leaves %s alone', (name) => expect(bundledMedia(name)).toBeUndefined())
})

describe('review copy', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules() })
  const load = async (vars: Record<string, string>) => {
    vi.resetModules()
    for (const [name, value] of Object.entries({ NODE_ENV: 'production', NEXT_PUBLIC_SITE_URL: 'https://review.example', DEMO_CONTENT: 'true', ...vars })) vi.stubEnv(name, value)
    return import('@/lib/env')
  }
  it('is the only public site that may show samples', async () => {
    await expect(load({ CLIENT_REVIEW: 'false' })).rejects.toThrow('DEMO_CONTENT')
    await expect(load({ CLIENT_REVIEW: 'true' })).resolves.toBeTruthy()
  })
  it('never pays or sends, even with credentials', async () => {
    const env = await load({ CLIENT_REVIEW: 'true', SSLCOMMERZ_ENABLED: 'true', SSLCOMMERZ_STORE_ID: 'x', SSLCOMMERZ_STORE_PASSWORD: 'x', RESEND_API_KEY: 'x', EMAIL_FROM_ADDRESS: 'a@b.cd' })
    expect([env.onlinePaymentsEnabled, env.emailConfigured]).toEqual([false, false])
  })
  it.each(['VERCEL', 'SITE_ID'])('takes uploads on a serverless host only with a bucket (%s)', async (host) => {
    expect((await load({ CLIENT_REVIEW: 'true', [host]: '1' })).uploadsPossible).toBe(false)
  })
})

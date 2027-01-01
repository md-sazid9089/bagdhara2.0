import { createHash } from 'node:crypto'

import { expect, test } from '@playwright/test'

const nonceOf = (policy: string) => /'nonce-([^']+)'/.exec(policy)?.[1]

test('every page has a strict policy with a nonce of its own', async ({ request }) => {
  const seen = new Set<string>()
  for (const path of ['/', '/', '/checkout', '/press-kit', '/admin/login', '/nothing-here']) {
    const response = await request.get(path)
    const policy = response.headers()['content-security-policy']!
    const nonce = nonceOf(policy)!
    expect(nonce, path).toBeTruthy()
    seen.add(nonce)
    const scripts = /script-src ([^;]+)/.exec(policy)![1]!
    expect(scripts).toContain("'strict-dynamic'")
    expect(scripts).not.toMatch(/unsafe-inline|unsafe-eval|\*|https:/)
    expect(policy).toMatch(/object-src 'none'.*base-uri 'self'.*frame-ancestors 'self'/)
    // Every script carries the nonce of this very answer, or is allowed by its exact text.
    for (const [, tag, text] of (await response.text()).matchAll(/<script(?![^>]*application\/ld\+json)([^>]*)>([^<]*)/g)) {
      if (!tag!.includes('nonce=')) expect(policy, path).toContain(`'sha256-${createHash('sha256').update(text!).digest('base64')}'`)
      else expect(tag, path).toContain(`nonce="${nonce}"`)
    }
  }
  expect(seen.size).toBe(6)
  expect((await request.get('/')).headers()['content-security-policy']).toContain("style-src 'self' 'nonce-")
})

test('uploaded files and data can never run as a page', async ({ request }) => {
  for (const path of ['/api/health', '/assets/brand/crest.webp']) {
    expect((await request.get(path)).headers()['content-security-policy'], path).toContain("default-src 'none'")
  }
})

test('the browser refuses a script that was slipped into the page', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const result = await page.evaluate(async () => {
    const blocked: string[] = []
    document.addEventListener('securitypolicyviolation', (event) => blocked.push(event.effectiveDirective))
    const box = document.createElement('div')
    box.innerHTML = '<img src="x:" onerror="window.hacked=1"><iframe src="https://evil.example"></iframe>'
    document.body.append(box)
    const inline = document.createElement('script')
    inline.setAttribute('nonce', 'guess')
    inline.textContent = 'window.hacked=2'
    document.body.append(inline)
    await new Promise((done) => setTimeout(done, 400))
    return { hacked: (window as never as { hacked?: number }).hacked, blocked }
  })
  expect(result.blocked).toEqual(expect.arrayContaining(['script-src-attr', 'frame-src']))
  expect(result.hacked, 'the handler must not run').not.toBe(1)
})

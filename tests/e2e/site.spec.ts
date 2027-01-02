import { expect, test, type Locator, type Page } from '@playwright/test'

const SIZES = [[320, 568], [360, 740], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [844, 390]] as const

/** YouTube and map hosts are not needed here, and tests must not depend on them. */
async function open(page: Page, path = '/') {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(message.text())) errors.push(message.text()) })
  await page.route(/youtube|google/, (route) => route.abort())
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  return errors
}

for (const [width, height] of SIZES) {
  test(`home page at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const errors = await open(page)
    for (const id of ['top', 'music', 'tour', 'lineup', 'story', 'live', 'merch', 'booking']) await expect(page.locator(`#${id}`)).toBeAttached()
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += innerHeight) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((done) => setTimeout(done, 50)) }
    })
    expect(await page.evaluate(() => { scrollTo({ left: 200, behavior: 'instant' }); return scrollX })).toBe(0)
    // Nothing in the navigation overlaps or leaves the bar.
    const boxes = await page.locator('.nav > .logo, .nav > .bag, .nav > .menu, .nav .mp-dock').evaluateAll((items) => items.map((item) => item.getBoundingClientRect()).filter((box) => box.width).map(({ left, right }) => ({ left, right })).sort((a, b) => a.left - b.left))
    boxes.reduce((before, box) => { expect(box.left).toBeGreaterThanOrEqual(before - 0.5); return box.right }, 0)
    expect(boxes.at(-1)!.right).toBeLessThanOrEqual(width)
    // The page hides sideways overflow, so cut-off links have to be looked for.
    const cutOff = await page.locator('footer a, footer button, footer p, main > .sec a, main > .sec button').evaluateAll((items) => items.filter((item) => !item.closest('.reel, .windows, dialog') && item.getBoundingClientRect().right > innerWidth + 1).map((item) => item.textContent))
    expect(cutOff).toEqual([])
    expect(errors).toEqual([])
  })
}

test('the mobile menu goes to a section and gives focus back', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await open(page)
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('.mdlg')).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused()
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.locator('.mdlg').getByRole('link', { name: /Merch/ }).click()
  await expect.poll(() => page.locator('#merch h2:not(#qv-name)').evaluate((node) => Math.round(node.getBoundingClientRect().top)), { timeout: 10_000 }).toBeLessThan(260)
  await expect(page.locator('#merch h2:not(#qv-name)')).toBeInViewport()
})

test('a song without a recording never pretends to play', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Play Bus Sohokari' }).first().click()
  await expect(page.locator('#now-t')).toHaveText('বাস-সহকারী')
  await expect(page.locator('#now-msg')).toContainText('This song isn’t on the site yet.', { timeout: 15_000 })
  await expect(page.locator('.trk.on')).toHaveCount(0)
  await expect(page.locator('.mp.on')).toHaveCount(0)
})

test('real playback keeps every control in step', async ({ page }) => {
  // A silent recording stands in for an uploaded song.
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () { setTimeout(() => this.dispatchEvent(new Event('playing'))); return Promise.resolve() }
    HTMLMediaElement.prototype.pause = function () { setTimeout(() => this.dispatchEvent(new Event('pause'))) }
  })
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') return route.fallback()
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()).replaceAll('\\"src\\":null,\\"youtubeId\\"', '\\"src\\":\\"/test.mp3\\",\\"youtubeId\\"') })
  })
  await open(page)
  await page.getByRole('button', { name: 'Play Eto Bhebona' }).first().click()
  await expect(page.locator('.trk.on')).toHaveCount(1)
  await expect(page.locator('.trk.on .d')).toHaveText('Eto Bhebona')
  await expect(page.locator('#now-a')).toHaveText('Pause Eto Bhebona')
  await expect(page.locator('.mp-dock')).toHaveClass(/on/)
  await page.locator('#now-a').click()
  await expect(page.locator('.trk.on')).toHaveCount(0)
  await expect(page.locator('#now-a')).toHaveText('Play Eto Bhebona')
})

test('member profiles open, move on and close', async ({ page }) => {
  await open(page)
  await page.evaluate(() => scrollTo({ top: document.querySelector('#lu-journey')!.getBoundingClientRect().top + scrollY + 4, behavior: 'instant' }))
  const actor = page.getByRole('button', { name: 'Open profile: Kazi Zohad Yazdani' })
  await page.waitForTimeout(1200)
  await actor.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#lu-modal')).toBeVisible()
  await expect(page.locator('#lu-credit')).toHaveText('Kazi Zohad Yazdani')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#lu-credit')).toHaveText('Tawwkir Tazzammul Nishshobdo')
  await page.waitForTimeout(600)
  await page.keyboard.press('Escape')
  await expect(page.locator('#lu-modal')).not.toBeVisible()
  await expect(actor).toBeFocused()
})

test('tour filter hides the other shows', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Abroad' }).click()
  await expect(page.locator('.show:not(.hide)')).toHaveCount(2)
  await expect(page.getByText('Sample timetable.')).toBeVisible()
})

const invite = async (form: Locator, city: string) => {
  await form.getByLabel('Full name').fill('E2E Organizer')
  await form.getByLabel('Phone number').fill('01712345678')
  await form.getByLabel('City').fill(city)
}

test('booking letter: errors first, then a stored request in a closed envelope', async ({ page, request }) => {
  await open(page)
  const form = page.locator('#bookform')
  await form.getByRole('button', { name: 'Send invitation' }).click()
  await expect(form.getByText('This is needed.')).toHaveCount(3)
  await expect(form.getByLabel('Full name')).toBeFocused()
  await invite(form, 'Rajshahi')
  await expect(form.locator('.signed')).toHaveText('E2E Organizer')
  await form.getByLabel('Event type').selectOption('FESTIVAL')
  await form.getByLabel('Budget range').selectOption({ index: 2 })
  const sent = page.waitForRequest('**/api/site/bookings')
  await form.getByRole('button', { name: 'Send invitation' }).click()
  expect((await sent).postDataJSON()).toMatchObject({ fullName: 'E2E Organizer', eventType: 'FESTIVAL', budgetRange: '৳50,000 to ৳1,00,000', website: '' })
  await expect(page.getByText('চিঠি পৌঁছে গেছে!')).toBeVisible()
  await expect(page.locator('.pocket')).toBeInViewport()
  await expect(page.getByText('Your reference is')).toBeVisible()
  await page.getByRole('button', { name: 'Write another invitation' }).click()
  await expect(form.getByLabel('Full name')).toHaveValue('')
  await expect(form.getByLabel('Full name')).toBeFocused()
  expect((await request.get('/api/booking-requests')).status()).toBe(403)
})

test('booking letter: a failed request keeps the words and can be sent again', async ({ page }) => {
  await open(page)
  const form = page.locator('#bookform')
  await invite(form, 'Khulna')
  await page.route('**/api/site/bookings', (route) => route.fulfill({ status: 500, json: { message: 'The booking could not be saved. Please try again.' } }), { times: 1 })
  const keys: string[] = []
  page.on('request', (sent) => { if (sent.url().endsWith('/api/site/bookings')) keys.push(sent.postDataJSON().submissionKey) })
  await form.getByRole('button', { name: 'Send invitation' }).click()
  await expect(form.getByRole('alert')).toHaveText('The booking could not be saved. Please try again.')
  await expect(form.getByLabel('City')).toHaveValue('Khulna')
  await expect(page.getByText('চিঠি পৌঁছে গেছে!')).toHaveCount(0)
  await form.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('চিঠি পৌঁছে গেছে!')).toBeVisible()
  expect(new Set(keys).size).toBe(1)
  expect(keys).toHaveLength(2)
})

test('booking letter: the showcase can rehearse the animation but never confirms a booking', async ({ page }) => {
  await page.addInitScript(() => document.addEventListener('readystatechange', () => { document.documentElement.dataset.showcase = '' }))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const form = page.locator('#bookform')
  await invite(form, 'Sylhet')
  await form.getByRole('button', { name: 'Preview animation' }).click()
  await expect(page.getByText('No booking was sent or saved.')).toBeVisible()
  await expect(page.getByText('চিঠি পৌঁছে গেছে!')).toHaveCount(0)
  await page.getByRole('button', { name: 'Back to the letter' }).click()
  await expect(form.getByLabel('City')).toHaveValue('Sylhet')
})

test('bag survives a reload, and checkout stores the order', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: /^Choose size/ }).click()
  await page.locator('.qv').getByRole('button', { name: 'Add to bag' }).click()
  await expect(page.locator('#qv-err')).toHaveText('Choose a size first.')
  await page.locator('.qv').getByText('L', { exact: true }).click()
  await page.locator('.qv').getByRole('button', { name: 'One more' }).click()
  await page.locator('.qv').getByRole('button', { name: 'Add to bag' }).click()
  await expect(page.locator('#bag-n')).toHaveText('2')
  await page.reload()
  await expect(page.locator('#bag-n')).toHaveText('2')
  await page.locator('.bag').click()
  await page.getByRole('link', { name: 'Check out' }).click()
  await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible()
  await expect(page.locator('.drawer')).not.toBeVisible()
  await page.getByLabel('Your name').fill('E2E Fan')
  await page.getByLabel('Mobile number').fill('01812345678')
  await page.getByLabel('Address').fill('Road 1')
  await page.getByLabel('City or district').fill('Chattogram')
  await page.getByLabel('Delivery area').selectOption('inside')
  await expect(page.locator('dd.sum')).toHaveText('৳ 1,760')
  await page.getByRole('button', { name: 'Place order' }).click()
  await page.waitForURL(/\/order\//)
  await expect(page.getByRole('heading', { name: 'Thank you, E2E Fan' })).toBeVisible()
  await expect(page.locator('#bag-n')).toHaveText('0')
  // The order link shows neither the phone number nor the street address.
  expect(await page.content()).not.toMatch(/01812345678|Road 1/)
})

test('the other pages work', async ({ page }) => {
  for (const [path, heading] of [['/press-kit', 'Press kit'], ['/join', 'Hear about new shows'], ['/checkout', 'Checkout']] as const) {
    const errors = await open(page, path)
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    expect(errors).toEqual([])
  }
  expect((await page.request.get('/nothing-here')).status()).toBe(404)
})

test('search engines and uptime checks get honest answers', async ({ page, request }) => {
  expect(await (await request.get('/api/health')).json()).toEqual({ status: 'ok' })
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /admin')
  // The demo must never be listed, and its sample records are not facts.
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain('<loc>')
  await open(page)
  await expect(page.locator('link[rel=canonical]')).toHaveCount(1)
  const facts = await page.locator('script[type="application/ld+json"]').textContent()
  expect(facts).toContain('MusicGroup')
  expect(facts).not.toMatch(/MusicEvent|"Product"/)
})

test('music and video never play together', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () { setTimeout(() => this.dispatchEvent(new Event('playing'))); return Promise.resolve() }
  })
  await open(page)
  await page.locator('.frame .btn').click()
  await expect(page.locator('.frame iframe')).toHaveCount(1)
  await page.getByRole('button', { name: 'Play Bus Sohokari' }).first().click()
  await expect(page.locator('.frame iframe')).toHaveCount(0)
})

test('phones get the small pictures, and sections are ready once the first screen is painted', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const files: string[] = []
  page.on('request', (request) => files.push(new URL(request.url()).pathname))
  await open(page)
  await expect(page.locator('html[data-hold], html.early')).toHaveCount(0)
  expect(files).toContain('/assets/textures/coach-metal-phone.webp')
  expect(files).not.toContain('/assets/textures/coach-metal.webp')
  expect(files).toContain('/assets/fonts/archivo-latin.woff2')
  expect(await page.locator('.win img').first().evaluate((image: HTMLImageElement) => image.currentSrc)).toMatch(/-720x\d+\.webp$/)
})

test('everything can still be read and used when the animation library does not load', async ({ page }) => {
  let blocked = 0
  await page.route(/_next\/static\/chunks/, async (route) => {
    const response = await route.fetch()
    if (!(await response.text()).includes('InertiaPlugin')) return route.fulfill({ response })
    blocked++
    return route.abort()
  })
  const errors = await open(page)
  expect(blocked).toBeGreaterThan(0)
  await expect(page.locator('.coach')).toBeInViewport()
  await page.getByRole('button', { name: /^Choose size/ }).click()
  await expect(page.locator('.qv')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.qv')).not.toBeVisible()
  // Without the scroll animation, every chapter of the story is on the page.
  await expect(page.locator('.story.run')).toHaveCount(0)
  for (const chapter of await page.locator('.st-ch').all()) await expect(chapter).toBeVisible()
  expect(errors).toEqual([])
})

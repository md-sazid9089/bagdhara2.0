import { expect, test, type Page } from '@playwright/test'
import { TOTP } from 'otpauth'

const email = process.env.E2E_OWNER_EMAIL
const password = process.env.E2E_OWNER_PASSWORD

test('private areas refuse strangers', async ({ request }) => {
  for (const collection of ['users', 'orders', 'payments', 'booking-requests', 'organizer-contacts', 'subscribers', 'analytics-events', 'product-variants', 'rate-limits']) {
    expect((await request.get(`/api/${collection}`)).status(), collection).toBe(403)
  }
  const register = await request.post('/api/users/first-register', { data: { email: 'x@example.test', password: 'x'.repeat(16), name: 'x', role: 'OWNER' } })
  expect(register.status()).toBe(403)
  expect((await request.post('/api/orders', { data: {} })).status()).toBe(403)
  expect((await request.get('/api/payload-jobs/run')).status()).toBe(401)
  expect((await request.post('/api/site/bookings', { data: {}, headers: { origin: 'https://evil.example' } })).status()).toBe(403)
  await request.get('/admin/calendar').then(async (response) => expect(await response.text()).not.toContain('Booking:'))
})

test.describe('signed in as the owner', () => {
  test.skip(!email || !password, 'Set E2E_OWNER_EMAIL and E2E_OWNER_PASSWORD')
  // One account with one authenticator, so these run one after the other in one browser session.
  test.describe.configure({ mode: 'serial' })

  let page: Page
  let key = ''
  let recoveryCodes: string[] = []
  const errors: string[] = []
  /** A code works only once, so each use asks for a later one within the allowed half minute. */
  const code = (later = 0) => new TOTP({ secret: key }).generate({ timestamp: Date.now() + later * 30_000 })
  const signIn = async () => {
    await page.goto('/admin/login')
    await page.getByLabel('Email').fill(email!)
    await page.getByLabel('Password').fill(password!)
    await page.getByRole('button', { name: 'Login' }).click()
    await page.waitForURL(/\/admin\/two-step/, { timeout: 20_000 })
  }
  const ordersStatus = async () => (await page.request.get('/api/orders?limit=1', { headers: { origin: new URL(page.url()).origin } })).status()
  const write = (path: string, data: object) => page.request.patch(path, { data, headers: { origin: new URL(page.url()).origin } })

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage()
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => { if (/Content Security Policy/.test(message.text())) errors.push(message.text()) })
  })
  test.afterAll(() => page.close())

  test('a password alone opens nothing, and the first sign-in sets up an authenticator', async () => {
    await signIn()
    // Payload reads the session cookie only together with an origin, so the same request must work later on.
    expect(await ordersStatus(), 'a password alone').toBe(403)
    await page.getByRole('button', { name: 'Set up' }).click()
    await expect(page.locator('.bd-qr')).toBeVisible()
    key = (await page.locator('.bd-key').textContent())!.replace(/\s/g, '')
    await page.getByLabel('6-digit code').fill('000000')
    await page.getByRole('button', { name: 'Turn on two-step sign-in' }).click()
    await expect(page.locator('.bd-wrong')).toBeVisible()
    await page.getByLabel('6-digit code').fill(code())
    await page.getByRole('button', { name: 'Turn on two-step sign-in' }).click()
    await expect(page.getByRole('heading', { name: 'Save your recovery codes' })).toBeVisible()
    recoveryCodes = await page.locator('.bd-codes code').allTextContents()
    expect(recoveryCodes).toHaveLength(10)
    await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled()
    await page.getByLabel('I have saved these codes').check()
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByText('Published tracks')).toBeVisible({ timeout: 20_000 })
    expect(await ordersStatus(), 'after the second step').toBe(200)
  })

  test('a letter from the site reaches the booking requests', async ({ page: visitor }) => {
    await visitor.route(/youtube|google/, (route) => route.abort())
    await visitor.goto('/#booking')
    const sender = `Dashboard check ${Date.now()}`
    await visitor.getByLabel('Full name').fill(sender)
    await visitor.getByLabel('Phone number').fill('01712345678')
    await visitor.getByLabel('City').fill('Cumilla')
    await visitor.getByLabel('Event type').selectOption('CONCERT')
    await visitor.getByRole('button', { name: 'Send invitation' }).click()
    const reference = await visitor.locator('.arrived-ref b').textContent()
    await page.goto('/admin/collections/booking-requests')
    await page.getByRole('link', { name: sender }).or(page.locator('tr', { hasText: sender }).getByRole('link')).first().click()
    await expect(page.locator('#field-fullName')).toHaveValue(sender)
    await expect(page.locator('#field-city')).toHaveValue('Cumilla')
    await expect(page.locator('#field-reference')).toHaveValue(reference!)
  })

  test('dashboard, calendar and analytics open, and a published change reaches the site', async () => {
    await page.goto('/admin/calendar?month=2027-01')
    await expect(page.getByText('Sample: Dhaka')).toBeVisible()
    await page.goto('/admin/analytics')
    await expect(page.getByRole('heading', { name: 'Analytics' })).toBeVisible()

    const { docs } = await (await page.request.get('/api/tracks?where[slug][equals]=priyonmoyee')).json()
    const track = docs[0]
    const change = (data: object, query = '') => write(`/api/tracks/${track.id}${query}`, data)
    const home = async (server = '') => (await page.request.get(`${server}/`)).text()
    const second = 'http://localhost:3001'
    try {
      expect(await home(second), 'the second server has the page in its cache').toContain(track.title)
      expect((await change({ title: 'Draft only title' }, '?draft=true')).ok()).toBe(true)
      expect(await home()).not.toContain('Draft only title')
      expect((await change({ title: 'Published title', _status: 'published' })).ok()).toBe(true)
      expect(await home()).toContain('Published title')
      expect(await home(second), 'a change on one server reaches the other').toContain('Published title')
    } finally {
      await change({ title: track.title, _status: 'published' })
    }
    expect(await home()).toContain(track.title)
    expect(await home(second)).toContain(track.title)
  })

  test('an upload gets a unique name', async () => {
    await page.goto('/admin/collections/media/create')
    await page.locator('input[type=file]').setInputFiles('public/assets/brand/crest-phone.webp')
    await page.getByLabel(/Description|Alt/i).first().fill('E2E crest')
    await page.getByRole('button', { name: 'Save' }).click()
    await page.waitForURL(/\/admin\/collections\/media\/\d+/)
    const id = page.url().split('/').at(-1)!.split('?')[0]
    const { filename, originalFilename } = await (await page.request.get(`/api/media/${id}`)).json()
    expect(filename).toMatch(/^crest-phone-[0-9a-f]{10}\.webp$/)
    expect(originalFilename).toBe('crest-phone.webp')
    expect((await page.request.delete(`/api/media/${id}`, { headers: { origin: new URL(page.url()).origin } })).ok()).toBe(true)
  })

  test('a draft that is not complete cannot be scheduled, and the editor says why', async () => {
    const origin = new URL(page.url()).origin
    const made = await (await page.request.post('/api/concerts?draft=true', { data: { _status: 'draft' }, headers: { origin } })).json()
    try {
      await page.goto(`/admin/collections/concerts/${made.doc.id}`)
      await page.waitForLoadState('networkidle')
      await page.locator('.form-submit .popup button').first().click()
      await page.getByText('Schedule Publish').first().click()
      const time = page.locator('.schedule-publish .react-datepicker__input-container input')
      await time.fill(`01/02/${new Date().getFullYear() + 1} 10:00 AM`)
      await time.press('Enter')
      await page.locator('.schedule-publish').getByRole('button', { name: 'Save' }).click()
      await expect(page.getByText(/Not scheduled.*Title.*Venue/)).toBeVisible()
      await expect(page.getByText('No upcoming events scheduled.')).toBeVisible()
    } finally {
      await page.request.delete(`/api/concerts/${made.doc.id}`, { headers: { origin } })
    }
  })

  test('the next sign-in asks for a code, and a recovery code works once', async () => {
    await page.context().clearCookies()
    await signIn()
    await expect(page.getByText(`You are signing in as ${email}`)).toBeVisible()
    await page.getByLabel('6-digit code').fill('000000')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.locator('.bd-wrong')).toBeVisible()
    await page.getByRole('button', { name: 'I do not have my phone' }).click()
    await page.getByLabel('Recovery code').fill(recoveryCodes[0]!)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByText('Published tracks')).toBeVisible({ timeout: 20_000 })

    await page.context().clearCookies()
    await signIn()
    await page.getByRole('button', { name: 'I do not have my phone' }).click()
    await page.getByLabel('Recovery code').fill(recoveryCodes[0]!)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.locator('.bd-wrong')).toBeVisible()
    await page.getByRole('button', { name: 'Use the app instead' }).click()
    await page.getByLabel('6-digit code').fill(code(1))
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByText('Published tracks')).toBeVisible({ timeout: 20_000 })
    expect(errors).toEqual([])
  })
})

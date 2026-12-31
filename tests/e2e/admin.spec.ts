import { expect, test } from '@playwright/test'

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

  test('dashboard, calendar and analytics open, and a published change reaches the site', async ({ page }) => {
    await page.goto('/admin/login')
    await page.getByLabel('Email').fill(email!)
    await page.getByLabel('Password').fill(password!)
    await page.getByRole('button', { name: 'Login' }).click()
    await expect(page.getByText('Published tracks')).toBeVisible({ timeout: 20_000 })
    await page.goto('/admin/calendar?month=2027-01')
    await expect(page.getByText('Sample: Dhaka')).toBeVisible()
    await page.goto('/admin/analytics')
    await expect(page.getByRole('heading', { name: 'Analytics' })).toBeVisible()

    const { docs } = await (await page.request.get('/api/tracks?where[slug][equals]=priyonmoyee')).json()
    const track = docs[0]
    const change = (data: object, query = '') => page.request.patch(`/api/tracks/${track.id}${query}`, { data, headers: { origin: new URL(page.url()).origin } })
    const home = async () => (await page.request.get('/')).text()
    try {
      expect((await change({ title: 'Draft only title' }, '?draft=true')).ok()).toBe(true)
      expect(await home()).not.toContain('Draft only title')
      expect((await change({ title: 'Published title', _status: 'published' })).ok()).toBe(true)
      expect(await home()).toContain('Published title')
    } finally {
      await change({ title: track.title, _status: 'published' })
    }
    expect(await home()).toContain(track.title)
  })
})

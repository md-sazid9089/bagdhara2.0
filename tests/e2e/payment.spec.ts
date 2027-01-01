import { expect, test, type Page } from '@playwright/test'

async function orderOnline(page: Page, name: string) {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: /^Choose size/ }).click()
  await page.locator('.qv').getByText('M', { exact: true }).click()
  await page.locator('.qv').getByRole('button', { name: 'Add to bag' }).click()
  await expect(page.locator('#bag-n')).toHaveText('1')
  await page.goto('/checkout')
  await page.getByLabel('Your name').fill(name)
  await page.getByLabel('Mobile number').fill('01812345678')
  await page.getByLabel('Email').fill('fan@example.test')
  await page.getByLabel('Address').fill('Road 1')
  await page.getByLabel('City or district').fill('Chattogram')
  await page.getByLabel('Delivery area').selectOption('inside')
  await page.getByLabel('Pay online').check()
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByRole('heading', { name: /^Test payment of BDT/ })).toBeVisible()
}

test('a failed online payment can be paid again for the same order', async ({ page }) => {
  await orderOnline(page, 'E2E Retry')
  const first = page.url()
  await page.getByRole('button', { name: 'Fail' }).click()
  await page.waitForURL(/\/order\//)
  await expect(page.getByText('The payment failed')).toBeVisible()
  await expect(page.getByText(/We hold your items until \d\d:\d\d/)).toBeVisible()
  const number = await page.locator('.lede b').textContent()

  await page.getByRole('button', { name: 'Pay again' }).click()
  await expect(page.getByRole('heading', { name: /^Test payment of BDT/ })).toBeVisible()
  expect(page.url(), 'each attempt has its own transaction').not.toBe(first)
  await page.getByRole('button', { name: 'Pay', exact: true }).click()
  await page.waitForURL(/\/order\//)
  await expect(page.getByText('Paid', { exact: true })).toBeVisible()
  await expect(page.locator('.lede b')).toHaveText(number!)
  await expect(page.getByRole('button', { name: /Pay again|Open the payment page/ })).toHaveCount(0)
})

test('returning from the payment page without paying never shows an order as paid', async ({ page }) => {
  await orderOnline(page, 'E2E Cancel')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.waitForURL(/\/order\//)
  await expect(page.getByText('The payment was cancelled')).toBeVisible()
  await expect(page.getByText('Paid', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Pay again' })).toBeVisible()
})

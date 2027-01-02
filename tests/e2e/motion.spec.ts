import { expect, test, type Page } from '@playwright/test'

async function open(page: Page, path = '/') {
  await page.route(/youtube|google/, (route) => route.abort())
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(700)
}

/** Scrolls to a point between two stops as a visitor would, and lets go there. */
async function stopAt(page: Page, track: string, view: string, last: number, from: number, to: number) {
  const size = await page.evaluate(([track, view, last, from]) => {
    const box = document.querySelector(track)!.getBoundingClientRect()
    const step = (box.height - document.querySelector<HTMLElement>(view)!.offsetHeight) / last
    scrollTo({ top: box.top + scrollY + from * step, behavior: 'instant' })
    return step
  }, [track, view, last, from] as const)
  await page.mouse.move(600, 420)
  await page.waitForTimeout(250)
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, ((to - from) * size) / 4); await page.waitForTimeout(40) }
  await page.waitForTimeout(950)
}

test('the lineup never rests between two members, and the name belongs to the one in the middle', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await open(page)
  for (const [from, to, rests] of [[0.02, 0.5, 1], [1.02, 1.45, 2], [2.98, 2.5, 2], [3.02, 3.4, 4]] as const) {
    await stopAt(page, '#lu-journey', '#lu-view', 4, from, to)
    const actor = page.locator('.lu-actor').nth(rests)
    const box = (await actor.boundingBox())!
    expect(Math.abs(box.x + box.width / 2 - 683)).toBeLessThan(2)
    await expect(actor).toHaveAttribute('aria-label', `Open profile: ${await page.locator('#lu-who').textContent()}`)
    await expect(page.locator('#lu-caption')).toHaveCSS('opacity', '1')
  }
})

test('truck, sign, text and photos of the story settle on the same chapter', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await open(page)
  const visible = (selector: string) => page.locator(selector).evaluateAll((items) => items.flatMap((item, i) => {
    const chapter = item.closest('.st-ch')
    return Number(getComputedStyle(item).opacity) > 0.01 && (!chapter || getComputedStyle(chapter).visibility === 'visible') ? [i] : []
  }))
  for (const [from, to, rests] of [[0.02, 0.5, 1], [1.02, 1.45, 2], [2.98, 2.5, 2], [2.02, 2.4, 3]] as const) {
    await stopAt(page, '#story', '.st-view', 3, from, to)
    for (const selector of ['.st-txt', '.st-big', '.st-small', '.st-num']) expect(await visible(selector)).toEqual([rests])
  }
})

test('a section opened by its address starts at its first stop', async ({ page }) => {
  await open(page, '/#story')
  await expect(page.locator('.story.run')).toHaveCount(1)
  await expect(page.locator('.st-txt').first()).toHaveCSS('opacity', '1')
  await expect.poll(() => page.locator('.st-truck').evaluate((truck) => truck.getBoundingClientRect().left)).toBeGreaterThan(20)
  await open(page, '/#lineup')
  await expect(page.locator('.lu-actor').first()).toHaveCSS('opacity', '1')
})

test('the navigation takes the colours of every section and stays readable', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await open(page)
  const contrast = () => page.evaluate(() => {
    const light = (colour: string) => {
      const [r, g, b] = (colour.match(/[\d.]+/g) ?? []).map(Number).map((value) => (colour.startsWith('color') ? value : value / 255)).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    }
    const ratio = (a: string, b: string) => { const [low, high] = [light(a), light(b)].sort((x, y) => x - y); return (high! + 0.05) / (low! + 0.05) }
    const colour = (selector: string, name: 'color' | 'backgroundColor') => getComputedStyle(document.querySelector(selector)!)[name]
    const back = colour('.nav', 'backgroundColor')
    return { back, ink: ratio(colour('.nav', 'color'), back), count: ratio(colour('#bag-n', 'color'), colour('.bag', 'backgroundColor')), line: ratio(getComputedStyle(document.querySelector('.links i')!).borderTopColor, back) }
  })
  const seen = new Set<string>()
  const ids = ['top', 'music', 'tour', 'lineup', 'story', 'live', 'merch', 'booking']
  for (const id of [...ids, ...ids.toReversed()]) {
    await page.evaluate((id) => scrollTo({ top: document.getElementById(id)!.getBoundingClientRect().top + scrollY - (id === 'top' ? 100 : 0), behavior: 'instant' }), id)
    await expect(page.locator('html')).toHaveAttribute('data-around', id)
    await expect(page.locator('html[data-around-move]')).toHaveCount(0)
    const now = await contrast()
    seen.add(now.back)
    expect(now.ink, id).toBeGreaterThan(7)
    expect(now.count, id).toBeGreaterThan(4.5)
    expect(now.line, id).toBeGreaterThan(4.5)
  }
  expect(seen.size).toBe(8)
})

test('tickets keep their size, their name and their action', async ({ page }) => {
  for (const [width, height, low] of [[360, 800, 130], [1440, 900, 140]] as const) {
    await page.setViewportSize({ width, height })
    await open(page)
    const ticket = page.getByRole('button', { name: /^Tickets for / }).first()
    await ticket.scrollIntoViewIfNeeded()
    const box = (await ticket.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(low)
    expect(box.height).toBeGreaterThanOrEqual(44)
    await ticket.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('dialog.sheet')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog.sheet')).not.toBeVisible()
  }
})

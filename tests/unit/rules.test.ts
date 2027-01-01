import { describe, expect, it } from 'vitest'

import { slugify } from '@/collections/shared'
import { adminPolicy, publicPolicy, uploadAddresses } from '@/lib/csp'
import { canMoveOrder, dateParts, dhakaDay, isBangladeshiMobile, isPastConcert, normalizePhone, taka } from '@/lib/rules'
import { bookingSchema, fieldErrors, orderSchema, trackSchema } from '@/services/schemas'
import { validationMatches } from '@/services/sslcommerz'

describe('phone numbers', () => {
  it.each([['+880 1712-345678', '01712345678'], ['০১৭১২৩৪৫৬৭৮', '01712345678'], ['008801712345678', '01712345678']])('reads %s', (input, output) => {
    expect(normalizePhone(input)).toBe(output)
    expect(isBangladeshiMobile(input)).toBe(true)
  })
  it.each(['01212345678', '0171234567', 'abc', ''])('refuses %s', (input) => expect(isBangladeshiMobile(input)).toBe(false))
})

describe('concert dates follow the calendar in Dhaka', () => {
  const show = '2027-01-22T13:00:00.000Z'
  it('stays upcoming until the day is over', () => {
    expect(isPastConcert(show, 'SCHEDULED', new Date('2027-01-22T17:59:00Z'))).toBe(false)
    expect(isPastConcert(show, 'SCHEDULED', new Date('2027-01-22T18:01:00Z'))).toBe(true)
  })
  it('archives a completed concert at once', () => expect(isPastConcert(show, 'COMPLETED', new Date('2027-01-01'))).toBe(true))
  it('uses the local day', () => expect(dhakaDay('2027-01-21T20:00:00Z')).toBe('2027-01-22'))
})

it('moves orders forward only', () => {
  expect(canMoveOrder('PENDING', 'CONFIRMED')).toBe(true)
  expect(canMoveOrder('CANCELLED', 'PENDING')).toBe(false)
  expect(canMoveOrder('PENDING', 'DELIVERED')).toBe(false)
  expect(canMoveOrder('DELIVERED', 'RETURNED')).toBe(true)
})
it('writes prices and slugs', () => {
  expect(taka(1250)).toBe('৳ 1,250')
  expect(slugify('No Problem T-shirt!')).toBe('no-problem-t-shirt')
  expect(slugify('পঁচিশ বছর')).toContain('-')
})

describe('forms', () => {
  const booking = { fullName: 'A', phone: '01712345678', city: 'Dhaka', submissionKey: crypto.randomUUID() }
  it('needs only name, phone and city', () => expect(bookingSchema.safeParse({ ...booking, email: '', proposedDate: '' }).success).toBe(true))
  it('explains each problem', () => {
    const result = bookingSchema.safeParse({ ...booking, fullName: ' ', proposedDate: '2020-01-01', email: 'x' })
    expect(Object.keys(fieldErrors(result.error!)).sort()).toEqual(['email', 'fullName', 'proposedDate'])
  })
  it('never accepts a price or a negative quantity from the browser', () => {
    const order = { submissionKey: crypto.randomUUID(), paymentMethod: 'COD', expectedTotal: 1, customer: { name: 'A', phone: '01712345678', address: 'x', city: 'y', zone: 'inside' } }
    expect(orderSchema.safeParse({ ...order, items: [{ variantId: 1, quantity: -1 }] }).success).toBe(false)
    expect(orderSchema.parse({ ...order, items: [{ variantId: 1, quantity: 1, price: 0 }] }).items[0]).not.toHaveProperty('price')
  })
  it('does not let a visitor report orders or bookings', () => {
    expect(trackSchema.safeParse({ type: 'order_placed', path: '/' }).success).toBe(false)
    expect(trackSchema.parse({ type: 'page_view', path: '/x?secret=1' }).path).toBe('/x')
  })
})

describe('SSLCommerz validation', () => {
  const good = { status: 'VALID', tran_id: 'T1', currency_type: 'BDT', currency_amount: '550.00', risk_level: '0' }
  it('accepts an exact match', () => expect(validationMatches(good, 'T1', 550)).toBe(true))
  it.each([{ status: 'FAILED' }, { tran_id: 'T2' }, { currency_amount: '1.00' }, { currency_type: 'USD' }, { risk_level: '1' }])('refuses %o', (change) =>
    expect(validationMatches({ ...good, ...change }, 'T1', 550)).toBe(false))
})

describe('dates are written the way browsers write them for Dhaka', () => {
  it('matches the time zone data for every day of four years, just before and after midnight', () => {
    const format = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', ...options }).format(date)
    for (let day = 0; day < 1461; day += 1) {
      for (const minute of [17 * 60 + 59, 18 * 60]) {
        const date = new Date(Date.UTC(2025, 0, 1 + day, 0, minute))
        const { day: number, month, year } = dateParts(date)
        expect(`${Number(number)} ${month} ${year}`).toBe(format(date, { day: 'numeric', month: 'short', year: 'numeric' }))
      }
    }
  })
  it('groups large amounts', () => expect([0, 999, 1000, 1234567].map(taka)).toEqual(['৳ 0', '৳ 999', '৳ 1,000', '৳ 1,234,567']))
})

describe('content security policy', () => {
  const live = { nonce: 'n', https: true, development: false }
  it('keeps development exceptions and wildcards out of production', () => {
    for (const policy of [publicPolicy(live), adminPolicy(live)]) {
      expect(policy).not.toMatch(/unsafe-eval|ws:|\*/)
      expect(policy).toContain('upgrade-insecure-requests')
      expect(/script-src [^;]+/.exec(policy)![0]).not.toContain('unsafe-inline')
    }
    expect(publicPolicy({ ...live, development: true })).toContain("'unsafe-eval'")
  })
  it('lets only the dashboard upload to the bucket', () => {
    const uploads = uploadAddresses('https://account.r2.cloudflarestorage.com', 'media')
    expect(uploads).toEqual(['https://account.r2.cloudflarestorage.com', 'https://media.account.r2.cloudflarestorage.com'])
    expect(adminPolicy({ ...live, uploads })).toContain(`connect-src 'self' ${uploads.join(' ')}`)
    expect(publicPolicy({ ...live, uploads })).not.toContain('cloudflarestorage')
    expect(uploadAddresses(undefined, 'media')).toEqual([])
  })
})
